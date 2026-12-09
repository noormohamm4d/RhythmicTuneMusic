import { useCallback, useEffect, useRef, useState } from 'react';
import type { RepeatMode, Song } from '../types/music';
import { getNextTrackIndex, getPrevTrackIndex } from '../utils/musicLogic';

function buildLocalFallbackMix(seed: Song, pool: Song[]): Song[] {
  const sameAlbum = pool.filter(
    (s) => s.id !== seed.id && s.album.toLowerCase() === seed.album.toLowerCase(),
  );
  const sameArtist = pool.filter(
    (s) =>
      s.id !== seed.id &&
      s.artist.toLowerCase() === seed.artist.toLowerCase() &&
      !sameAlbum.some((a) => a.id === s.id),
  );
  const sameGenre = pool.filter(
    (s) =>
      s.id !== seed.id &&
      s.genre === seed.genre &&
      !sameAlbum.some((a) => a.id === s.id) &&
      !sameArtist.some((a) => a.id === s.id),
  );
  const others = pool.filter(
    (s) =>
      s.id !== seed.id &&
      !sameAlbum.some((a) => a.id === s.id) &&
      !sameArtist.some((a) => a.id === s.id) &&
      !sameGenre.some((a) => a.id === s.id),
  );

  return [
    ...sameAlbum.map((s) => ({ ...s, radioReason: 'Same album' })),
    ...sameArtist.map((s) => ({ ...s, radioReason: `More by ${seed.artist}` })),
    ...sameGenre.map((s) => ({ ...s, radioReason: `Similar ${seed.genre}` })),
    ...others.slice(0, 6).map((s) => ({ ...s, radioReason: 'Recommended' })),
  ].slice(0, 15);
}

export function useAudioPlayer(initialSongs: Song[]) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const radioAbortRef = useRef<AbortController | null>(null);
  const radioRequestSeqRef = useRef(0);
  const initialSongsRef = useRef<Song[]>(initialSongs);
  initialSongsRef.current = initialSongs;

  const [queue, setQueue] = useState<Song[]>(initialSongs);
  const [currentIndex, setCurrentIndex] = useState<number>(initialSongs.length > 0 ? 0 : -1);
  const [queueSourceLabel, setQueueSourceLabel] = useState<string>('Featured Queue');
  const [radioLoading, setRadioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(initialSongs[0]?.duration ?? 0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [autoplay, setAutoplay] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const currentSong = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const cancelPendingRadio = useCallback(() => {
    radioRequestSeqRef.current += 1;
    if (radioAbortRef.current) {
      radioAbortRef.current.abort();
      radioAbortRef.current = null;
    }
    setRadioLoading(false);
  }, []);

  // Keep refs fresh for native audio element event callbacks
  const stateRef = useRef({
    queueLength: queue.length,
    currentIndex,
    shuffle,
    repeatMode,
    autoplay,
  });
  stateRef.current = {
    queueLength: queue.length,
    currentIndex,
    shuffle,
    repeatMode,
    autoplay,
  };

  // Initialize queue once when initialSongs populate if nothing is queued yet
  useEffect(() => {
    if (queue.length === 0 && initialSongs.length > 0) {
      setQueue(initialSongs);
      setCurrentIndex(0);
      setDuration(initialSongs[0].duration);
    }
  }, [initialSongs, queue.length]);

  // Mount persistent Audio instance once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      setAudioError(null);
    };
    const handlePlay = () => {
      setIsPlaying(true);
      setAudioError(null);
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Unable to stream this audio source.');
    };
    const handleEnded = () => {
      const snap = stateRef.current;
      const nextIdx = getNextTrackIndex({
        queueLength: snap.queueLength,
        currentIndex: snap.currentIndex,
        shuffle: snap.shuffle,
        repeatMode: snap.repeatMode,
        fromTrackEnd: true,
        autoplay: snap.autoplay,
      });
      if (nextIdx === null) {
        setIsPlaying(false);
        return;
      }
      if (nextIdx === snap.currentIndex) {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
      } else {
        setCurrentIndex(nextIdx);
        setIsPlaying(true);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('ended', handleEnded);
      audioRef.current = null;
      if (radioAbortRef.current) {
        radioAbortRef.current.abort();
      }
    };
  }, []);

  // Load new track when currentSong changes
  const lastLoadedIdRef = useRef<string | null>(null);
  const shouldPlayOnLoadRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;

    if (lastLoadedIdRef.current !== currentSong.id) {
      lastLoadedIdRef.current = currentSong.id;
      setCurrentTime(0);
      setDuration(currentSong.duration);
      setAudioError(null);
      audio.src = currentSong.audioUrl;
      audio.load();
      if (shouldPlayOnLoadRef.current || isPlaying) {
        shouldPlayOnLoadRef.current = false;
        audio.play().catch(() => {
          setIsPlaying(false);
        });
      }
    }
  }, [currentSong, isPlaying]);

  // Sync volume & mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const playSong = useCallback(
    (song: Song, nextQueue?: Song[], sourceLabel?: string) => {
      cancelPendingRadio();

      const targetQueue = nextQueue && nextQueue.length > 0 ? nextQueue : queue.length > 0 ? queue : [song];
      const idx = targetQueue.findIndex((s) => s.id === song.id);
      const resolvedQueue = idx >= 0 ? targetQueue : [song, ...targetQueue];
      const resolvedIdx = idx >= 0 ? idx : 0;

      setQueue(resolvedQueue);
      if (sourceLabel) {
        setQueueSourceLabel(sourceLabel);
      } else if (nextQueue) {
        setQueueSourceLabel('Up Next');
      }

      if (currentSong && currentSong.id === song.id && audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => setIsPlaying(false));
        } else {
          audioRef.current.pause();
        }
        return;
      }

      shouldPlayOnLoadRef.current = true;
      setCurrentIndex(resolvedIdx);
      setIsPlaying(true);
    },
    [queue, currentSong, cancelPendingRadio],
  );

  /**
   * Plays a song selected from Search immediately, then seamlessly populates
   * the Up Next queue with a Balanced Mix Smart Radio (same album/movie,
   * same artist/singer, and similar genre/mood/language).
   */
  const playWithRadio = useCallback(
    (song: Song, onRelatedLoaded?: (related: Song[]) => void) => {
      if (currentSong && currentSong.id === song.id && audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => setIsPlaying(false));
        } else {
          audioRef.current.pause();
        }
        return;
      }

      cancelPendingRadio();
      const seq = radioRequestSeqRef.current;
      const controller = new AbortController();
      radioAbortRef.current = controller;

      const seedSong: Song = { ...song, radioReason: 'Selected track' };
      shouldPlayOnLoadRef.current = true;
      setQueue([seedSong]);
      setCurrentIndex(0);
      setQueueSourceLabel(`Smart Radio · Based on ${song.title}`);
      setIsPlaying(true);
      setRadioLoading(true);

      const params = new URLSearchParams({
        id: song.id,
        title: song.title,
        artist: song.artist,
        album: song.album,
        genre: String(song.genre),
      });
      if (song.rawGenre) params.set('rawGenre', song.rawGenre);
      if (song.artistId) params.set('artistId', String(song.artistId));
      if (song.collectionId) params.set('collectionId', String(song.collectionId));

      fetch(`/api/itunes/related?${params.toString()}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (seq !== radioRequestSeqRef.current) return;
          const fetched: Song[] =
            data && Array.isArray(data.songs) ? (data.songs as Song[]) : [];
          const related =
            fetched.length > 0
              ? fetched
              : buildLocalFallbackMix(seedSong, initialSongsRef.current);

          if (related.length > 0) {
            setQueue([seedSong, ...related]);
            if (onRelatedLoaded) {
              onRelatedLoaded(related);
            }
          }
        })
        .catch((err) => {
          if ((err as Error)?.name === 'AbortError' || seq !== radioRequestSeqRef.current) {
            return;
          }
          const fallback = buildLocalFallbackMix(seedSong, initialSongsRef.current);
          if (fallback.length > 0) {
            setQueue([seedSong, ...fallback]);
          }
        })
        .finally(() => {
          if (seq === radioRequestSeqRef.current) {
            setRadioLoading(false);
          }
        });
    },
    [currentSong, cancelPendingRadio],
  );

  const selectQueueIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      const target = queue[index];
      if (currentSong && target.id === currentSong.id && audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => setIsPlaying(false));
        } else {
          audioRef.current.pause();
        }
        return;
      }
      shouldPlayOnLoadRef.current = true;
      setCurrentIndex(index);
      setIsPlaying(true);
    },
    [queue, currentSong],
  );

  const playPlaylist = useCallback(
    (songs: Song[], startIndex = 0, sourceLabel = 'Playlist Queue') => {
      if (songs.length === 0) return;
      cancelPendingRadio();
      shouldPlayOnLoadRef.current = true;
      lastLoadedIdRef.current = null;
      setQueue(songs);
      setQueueSourceLabel(sourceLabel);
      setCurrentIndex(Math.max(0, Math.min(startIndex, songs.length - 1)));
      setIsPlaying(true);
    },
    [cancelPendingRadio],
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (!audio.src) {
      audio.src = currentSong.audioUrl;
    }
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [currentSong]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const clamped = Math.max(0, Math.min(seconds, duration || seconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [duration],
  );

  const nextTrack = useCallback(() => {
    const nextIdx = getNextTrackIndex({
      queueLength: queue.length,
      currentIndex,
      shuffle,
      repeatMode,
      fromTrackEnd: false,
      autoplay: true,
    });
    if (nextIdx === null) return;
    shouldPlayOnLoadRef.current = true;
    setCurrentIndex(nextIdx);
    setIsPlaying(true);
  }, [queue.length, currentIndex, shuffle, repeatMode]);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = getPrevTrackIndex(queue.length, currentIndex);
    if (prevIdx === null) return;
    shouldPlayOnLoadRef.current = true;
    setCurrentIndex(prevIdx);
    setIsPlaying(true);
  }, [queue.length, currentIndex]);

  const setVolume = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(1, nextVol));
      setVolumeState(clamped);
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
      }
    },
    [isMuted],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const toggleAutoplay = useCallback(() => {
    setAutoplay((prev) => !prev);
  }, []);

  return {
    queue,
    currentIndex,
    currentSong,
    queueSourceLabel,
    radioLoading,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    autoplay,
    isExpanded,
    audioError,
    playSong,
    playWithRadio,
    selectQueueIndex,
    playPlaylist,
    togglePlay,
    seek,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleAutoplay,
    setIsExpanded,
  };
}
