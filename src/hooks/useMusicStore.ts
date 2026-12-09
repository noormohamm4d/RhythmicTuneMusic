import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  CURATED_PLAYLISTS,
  CURATED_SONGS,
  HERO_BANNER_URL,
} from '../../server/catalogData';
import type { Playlist, Song, UploadSongInput } from '../types/music';
import { BLUEPRINT_LIMITS, validatePlaylistInput, validateSongUpload } from '../utils/musicLogic';

const LOCAL_SONGS_KEY = 'rhythmictunes_guest_songs_v1';
const LOCAL_PLAYLISTS_KEY = 'rhythmictunes_guest_playlists_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function useMusicStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [heroBannerUrl, setHeroBannerUrl] = useState<string>(HERO_BANNER_URL);
  const [curatedSongs, setCuratedSongs] = useState<Song[]>(CURATED_SONGS);
  const [itunesSongs, setItunesSongs] = useState<Song[]>([]);
  const [extraSongsById, setExtraSongsById] = useState<Record<string, Song>>({});
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [genreLoading, setGenreLoading] = useState<boolean>(false);
  const [curatedPlaylists, setCuratedPlaylists] = useState<Playlist[]>(CURATED_PLAYLISTS);

  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [cloudPlaylists, setCloudPlaylists] = useState<Playlist[]>([]);
  const [guestSongs, setGuestSongs] = useState<Song[]>(() => readLocalJson<Song[]>(LOCAL_SONGS_KEY, []));
  const [guestPlaylists, setGuestPlaylists] = useState<Playlist[]>(() =>
    readLocalJson<Playlist[]>(LOCAL_PLAYLISTS_KEY, []),
  );

  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  // Fetch curated fallback & live Apple iTunes catalog from Express API
  useEffect(() => {
    let active = true;
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.heroBannerUrl === 'string') setHeroBannerUrl(data.heroBannerUrl);
        if (Array.isArray(data.songs) && data.songs.length > 0) setCuratedSongs(data.songs);
        if (Array.isArray(data.playlists) && data.playlists.length > 0) {
          setCuratedPlaylists(data.playlists);
        }
      })
      .catch(() => {
        // Fallback curated data is already hydrated synchronously
      });

    fetch('/api/itunes/discover')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.songs) && data.songs.length > 0) {
          setItunesSongs(data.songs);
        }
      })
      .catch(() => {
        // Curated studio tracks remain active as seamless fallback
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Auth readiness listener + private user profile upsert
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        const userRef = doc(db, 'users', nextUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'Listener').slice(0, 100),
              email: (nextUser.email || '').slice(0, 254),
              photoURL: (nextUser.photoURL || '').slice(0, 500),
              autoplay: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName: (nextUser.displayName || 'Listener').slice(0, 100),
              photoURL: (nextUser.photoURL || '').slice(0, 500),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('User profile sync skipped:', err);
        }
      } else {
        setCloudSongs([]);
        setCloudPlaylists([]);
      }
    });
    return unsubscribe;
  }, []);

  // Live Firestore subscriptions for signed-in user's songs and playlists
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    const songsQuery = query(
      collection(db, 'songs'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubSongs = onSnapshot(
      songsQuery,
      (snapshot) => {
        const items: Song[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            artist: String(data.artist ?? ''),
            album: String(data.album ?? ''),
            genre: String(data.genre ?? 'Other'),
            duration: Number(data.duration ?? 30),
            coverUrl: String(data.coverUrl ?? ''),
            audioUrl: String(data.audioUrl ?? ''),
            ownerId: String(data.ownerId ?? uid),
            isCurated: false,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        });
        setCloudSongs(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'songs');
      },
    );

    const playlistsQuery = query(
      collection(db, 'playlists'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubPlaylists = onSnapshot(
      playlistsQuery,
      (snapshot) => {
        const items: Playlist[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            description: String(data.description ?? ''),
            coverUrl: String(data.coverUrl ?? ''),
            songIds: Array.isArray(data.songIds) ? data.songIds.map(String) : [],
            ownerId: String(data.ownerId ?? uid),
            isCurated: false,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        });
        setCloudPlaylists(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'playlists');
      },
    );

    return () => {
      unsubSongs();
      unsubPlaylists();
    };
  }, [authReady, uid]);

  const userSongs = uid ? cloudSongs : guestSongs;
  const userPlaylists = uid ? cloudPlaylists : guestPlaylists;

  const allSongs = useMemo(() => {
    const seen = new Set<string>();
    const combined: Song[] = [];
    for (const song of [...userSongs, ...itunesSongs, ...curatedSongs]) {
      if (!seen.has(song.id)) {
        seen.add(song.id);
        combined.push(song);
      }
    }
    return combined;
  }, [userSongs, itunesSongs, curatedSongs]);

  const allKnownSongs = useMemo(() => {
    const seen = new Set<string>();
    const combined: Song[] = [];
    for (const song of [...allSongs, ...Object.values(extraSongsById)]) {
      if (!seen.has(song.id)) {
        seen.add(song.id);
        combined.push(song);
      }
    }
    return combined;
  }, [allSongs, extraSongsById]);

  const allPlaylists = useMemo(() => [...userPlaylists], [userPlaylists]);

  const registerSongs = useCallback((songs: Song[]) => {
    if (songs.length === 0) return;
    setExtraSongsById((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const s of songs) {
        if (!next[s.id]) {
          next[s.id] = s;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const loadGenreFromItunes = useCallback(async (genre: string) => {
    if (!genre || genre === 'All') return;
    setGenreLoading(true);
    try {
      const res = await fetch(`/api/itunes/discover?genre=${encodeURIComponent(genre)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.songs) && data.songs.length > 0) {
        setItunesSongs((prev) => {
          const seen = new Set(prev.map((s) => s.id));
          const additions = (data.songs as Song[]).filter((s) => !seen.has(s.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
    } catch {
      // Keep current library items intact
    } finally {
      setGenreLoading(false);
    }
  }, []);

  // Resolve any saved playlist iTunes song IDs that aren't already in memory
  useEffect(() => {
    const knownIds = new Set(allKnownSongs.map((s) => s.id));
    const missingItunesIds = Array.from(
      new Set(
        userPlaylists
          .flatMap((pl) => pl.songIds)
          .filter((id) => id.startsWith('itunes-') && !knownIds.has(id)),
      ),
    );
    if (missingItunesIds.length === 0) return;

    let active = true;
    fetch(`/api/itunes/lookup?ids=${encodeURIComponent(missingItunesIds.join(','))}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.songs)) return;
        registerSongs(data.songs as Song[]);
      })
      .catch(() => {
        // Ignore lookup error silently
      });
    return () => {
      active = false;
    };
  }, [userPlaylists, allKnownSongs, registerSongs]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google. Your library now syncs to the cloud.');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in could not be completed. Please try again.');
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      notify('Signed out. Local guest library active.');
    } catch {
      setAuthError('Unable to sign out right now.');
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const createSong = useCallback(
    async (input: UploadSongInput): Promise<Song> => {
      const errors = validateSongUpload(input);
      if (Object.keys(errors).length > 0) {
        throw new Error(Object.values(errors)[0]);
      }

      // Server-side URL verification via Express API
      const verifyRes = await fetch('/api/validate-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioUrl: input.audioUrl.trim(),
          coverUrl: input.coverUrl.trim(),
        }),
      });
      if (!verifyRes.ok) {
        const body = await verifyRes.json().catch(() => ({}));
        throw new Error(body.reason || 'Media URL failed validation.');
      }

      const cleanPayload = {
        title: input.title.trim().slice(0, BLUEPRINT_LIMITS.SONG_TITLE_MAX),
        artist: input.artist.trim().slice(0, BLUEPRINT_LIMITS.SONG_ARTIST_MAX),
        album: input.album.trim().slice(0, BLUEPRINT_LIMITS.SONG_ALBUM_MAX),
        genre: input.genre,
        duration: Math.round(input.duration),
        coverUrl: input.coverUrl.trim().slice(0, BLUEPRINT_LIMITS.SONG_URL_MAX),
        audioUrl: input.audioUrl.trim().slice(0, BLUEPRINT_LIMITS.SONG_URL_MAX),
      };

      if (uid) {
        try {
          const docRef = await addDoc(collection(db, 'songs'), {
            ...cleanPayload,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          notify(`Uploaded "${cleanPayload.title}" to your cloud library.`);
          return {
            id: docRef.id,
            ...cleanPayload,
            ownerId: uid,
            isCurated: false,
            createdAtMs: Date.now(),
          };
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'songs');
        }
      }

      const localSong: Song = {
        id: `local-song-${Date.now()}`,
        ...cleanPayload,
        isCurated: false,
        createdAtMs: Date.now(),
      };
      setGuestSongs((prev) => {
        const next = [localSong, ...prev];
        writeLocalJson(LOCAL_SONGS_KEY, next);
        return next;
      });
      notify(`Added "${cleanPayload.title}" to your library.`);
      return localSong;
    },
    [uid, notify],
  );

  const deleteSong = useCallback(
    async (songId: string) => {
      if (uid) {
        try {
          await deleteDoc(doc(db, 'songs', songId));
          notify('Removed uploaded track from your library.');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `songs/${songId}`);
        }
        return;
      }
      setGuestSongs((prev) => {
        const next = prev.filter((s) => s.id !== songId);
        writeLocalJson(LOCAL_SONGS_KEY, next);
        return next;
      });
      setGuestPlaylists((prev) => {
        const next = prev.map((pl) => ({
          ...pl,
          songIds: pl.songIds.filter((id) => id !== songId),
        }));
        writeLocalJson(LOCAL_PLAYLISTS_KEY, next);
        return next;
      });
      notify('Removed uploaded track from your library.');
    },
    [uid, notify],
  );

  const createPlaylist = useCallback(
    async (input: { name: string; description: string; coverUrl: string; songIds?: string[] }) => {
      const errors = validatePlaylistInput(input);
      if (Object.keys(errors).length > 0) {
        throw new Error(Object.values(errors)[0]);
      }

      const cleanPayload = {
        name: input.name.trim().slice(0, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX),
        description: input.description.trim().slice(0, BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX),
        coverUrl: input.coverUrl.trim().slice(0, BLUEPRINT_LIMITS.SONG_URL_MAX),
        songIds: (input.songIds ?? []).slice(0, BLUEPRINT_LIMITS.PLAYLIST_MAX_SONGS),
      };

      if (uid) {
        try {
          const docRef = await addDoc(collection(db, 'playlists'), {
            ...cleanPayload,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          notify(`Created playlist "${cleanPayload.name}".`);
          return docRef.id;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'playlists');
        }
      }

      const id = `local-pl-${Date.now()}`;
      const localPlaylist: Playlist = {
        id,
        ...cleanPayload,
        isCurated: false,
        createdAtMs: Date.now(),
      };
      setGuestPlaylists((prev) => {
        const next = [localPlaylist, ...prev];
        writeLocalJson(LOCAL_PLAYLISTS_KEY, next);
        return next;
      });
      notify(`Created playlist "${cleanPayload.name}".`);
      return id;
    },
    [uid, notify],
  );

  const updatePlaylist = useCallback(
    async (
      playlistId: string,
      updates: { name?: string; description?: string; coverUrl?: string; songIds?: string[] },
    ) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (!target) return;

      const merged = {
        name: (updates.name ?? target.name).trim().slice(0, BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX),
        description: (updates.description ?? target.description)
          .trim()
          .slice(0, BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX),
        coverUrl: (updates.coverUrl ?? target.coverUrl)
          .trim()
          .slice(0, BLUEPRINT_LIMITS.SONG_URL_MAX),
        songIds: (updates.songIds ?? target.songIds).slice(0, BLUEPRINT_LIMITS.PLAYLIST_MAX_SONGS),
      };

      const errors = validatePlaylistInput(merged);
      if (Object.keys(errors).length > 0) {
        throw new Error(Object.values(errors)[0]);
      }

      if (uid) {
        try {
          await updateDoc(doc(db, 'playlists', playlistId), {
            ...merged,
            updatedAt: serverTimestamp(),
          });
          notify(`Updated "${merged.name}".`);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `playlists/${playlistId}`);
        }
        return;
      }

      setGuestPlaylists((prev) => {
        const next = prev.map((pl) => (pl.id === playlistId ? { ...pl, ...merged } : pl));
        writeLocalJson(LOCAL_PLAYLISTS_KEY, next);
        return next;
      });
      notify(`Updated "${merged.name}".`);
    },
    [uid, userPlaylists, notify],
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (uid) {
        try {
          await deleteDoc(doc(db, 'playlists', playlistId));
          notify(target ? `Deleted playlist "${target.name}".` : 'Playlist deleted.');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `playlists/${playlistId}`);
        }
        return;
      }
      setGuestPlaylists((prev) => {
        const next = prev.filter((pl) => pl.id !== playlistId);
        writeLocalJson(LOCAL_PLAYLISTS_KEY, next);
        return next;
      });
      notify(target ? `Deleted playlist "${target.name}".` : 'Playlist deleted.');
    },
    [uid, userPlaylists, notify],
  );

  const toggleSongInPlaylist = useCallback(
    async (playlistId: string, songId: string) => {
      const target = userPlaylists.find((p) => p.id === playlistId);
      if (!target) return;

      const exists = target.songIds.includes(songId);
      let nextSongIds: string[];
      if (exists) {
        nextSongIds = target.songIds.filter((id) => id !== songId);
      } else {
        if (target.songIds.length >= BLUEPRINT_LIMITS.PLAYLIST_MAX_SONGS) {
          notify(`Playlists can hold up to ${BLUEPRINT_LIMITS.PLAYLIST_MAX_SONGS} tracks.`);
          return;
        }
        nextSongIds = [...target.songIds, songId];
      }

      await updatePlaylist(playlistId, { songIds: nextSongIds });
    },
    [userPlaylists, updatePlaylist, notify],
  );

  return {
    user,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
    heroBannerUrl,
    catalogLoading,
    genreLoading,
    allSongs,
    allKnownSongs,
    userSongs,
    curatedSongs,
    allPlaylists,
    userPlaylists,
    curatedPlaylists,
    statusNotice,
    registerSongs,
    loadGenreFromItunes,
    createSong,
    deleteSong,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    toggleSongInPlaylist,
  };
}
