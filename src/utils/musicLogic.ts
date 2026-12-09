import { GENRES, type Playlist, type RepeatMode, type Song, type SortOption, type UploadSongInput } from '../types/music';

// Verbatim constraints synchronized with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  SONG_TITLE_MAX: 120,
  SONG_ARTIST_MAX: 100,
  SONG_ALBUM_MAX: 120,
  SONG_URL_MAX: 500,
  SONG_DURATION_MIN: 1,
  SONG_DURATION_MAX: 7200,
  PLAYLIST_NAME_MAX: 80,
  PLAYLIST_DESC_MAX: 300,
  PLAYLIST_MAX_SONGS: 50,
  COVER_URL_REGEX: /^$|^(https?:\/\/|\/src\/assets\/images\/)/,
  AUDIO_URL_REGEX: /^(https?:\/\/|\/api\/audio\/)/,
} as const;

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function filterAndSortSongs(
  songs: Song[],
  options: {
    genre?: string;
    sortBy?: SortOption;
    query?: string;
  },
): Song[] {
  const genre = options.genre ?? 'All';
  const sortBy = options.sortBy ?? 'newest';
  const q = (options.query ?? '').trim().toLowerCase();

  const filtered = songs.filter((song) => {
    if (genre !== 'All' && song.genre !== genre) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q) ||
      song.album.toLowerCase().includes(q) ||
      song.genre.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'artist-asc':
        return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      case 'duration-asc':
        return a.duration - b.duration;
      case 'duration-desc':
        return b.duration - a.duration;
      case 'newest':
      default: {
        const aTime = a.createdAtMs ?? (a.year ?? 2024) * 1000;
        const bTime = b.createdAtMs ?? (b.year ?? 2024) * 1000;
        return bTime - aTime;
      }
    }
  });
  return sorted;
}

export function searchLibrary(
  songs: Song[],
  playlists: Playlist[],
  query: string,
): { songs: Song[]; playlists: Playlist[] } {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { songs: [], playlists: [] };
  }
  const matchedSongs = songs.filter(
    (song) =>
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q) ||
      song.album.toLowerCase().includes(q) ||
      song.genre.toLowerCase().includes(q),
  );
  const matchedPlaylists = playlists.filter(
    (pl) =>
      pl.name.toLowerCase().includes(q) ||
      pl.description.toLowerCase().includes(q),
  );
  return { songs: matchedSongs, playlists: matchedPlaylists };
}

export function getNextTrackIndex(params: {
  queueLength: number;
  currentIndex: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  fromTrackEnd?: boolean;
  autoplay?: boolean;
  randomValue?: number;
}): number | null {
  const {
    queueLength,
    currentIndex,
    shuffle,
    repeatMode,
    fromTrackEnd = false,
    autoplay = true,
    randomValue = Math.random(),
  } = params;

  if (queueLength <= 0) {
    return null;
  }

  if (fromTrackEnd && repeatMode === 'one') {
    return currentIndex >= 0 ? currentIndex : 0;
  }

  if (fromTrackEnd && !autoplay && repeatMode === 'off') {
    return null;
  }

  if (shuffle && queueLength > 1) {
    const clamped = Math.max(0, Math.min(0.999999, randomValue));
    let candidate = Math.floor(clamped * (queueLength - 1));
    if (candidate >= currentIndex) {
      candidate += 1;
    }
    return candidate;
  }

  const next = currentIndex + 1;
  if (next < queueLength) {
    return next;
  }

  if (repeatMode === 'all' || !fromTrackEnd) {
    return 0;
  }

  return null;
}

export function getPrevTrackIndex(queueLength: number, currentIndex: number): number | null {
  if (queueLength <= 0) {
    return null;
  }
  if (currentIndex <= 0) {
    return queueLength - 1;
  }
  return currentIndex - 1;
}

export function validateSongUpload(input: UploadSongInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const artist = input.artist.trim();
  const album = input.album.trim();
  const coverUrl = input.coverUrl.trim();
  const audioUrl = input.audioUrl.trim();

  if (!title) {
    errors.title = 'Song title is required.';
  } else if (title.length > BLUEPRINT_LIMITS.SONG_TITLE_MAX) {
    errors.title = `Title must be at most ${BLUEPRINT_LIMITS.SONG_TITLE_MAX} characters.`;
  }

  if (!artist) {
    errors.artist = 'Artist name is required.';
  } else if (artist.length > BLUEPRINT_LIMITS.SONG_ARTIST_MAX) {
    errors.artist = `Artist must be at most ${BLUEPRINT_LIMITS.SONG_ARTIST_MAX} characters.`;
  }

  if (!album) {
    errors.album = 'Album name is required.';
  } else if (album.length > BLUEPRINT_LIMITS.SONG_ALBUM_MAX) {
    errors.album = `Album must be at most ${BLUEPRINT_LIMITS.SONG_ALBUM_MAX} characters.`;
  }

  if (!(GENRES as readonly string[]).includes(input.genre)) {
    errors.genre = 'Choose a valid genre from the list.';
  }

  if (
    !Number.isFinite(input.duration) ||
    input.duration < BLUEPRINT_LIMITS.SONG_DURATION_MIN ||
    input.duration > BLUEPRINT_LIMITS.SONG_DURATION_MAX
  ) {
    errors.duration = `Duration must be between ${BLUEPRINT_LIMITS.SONG_DURATION_MIN} and ${BLUEPRINT_LIMITS.SONG_DURATION_MAX} seconds.`;
  }

  if (!audioUrl) {
    errors.audioUrl = 'Audio URL or studio preset is required.';
  } else if (audioUrl.length > BLUEPRINT_LIMITS.SONG_URL_MAX) {
    errors.audioUrl = `Audio URL must be at most ${BLUEPRINT_LIMITS.SONG_URL_MAX} characters.`;
  } else if (!BLUEPRINT_LIMITS.AUDIO_URL_REGEX.test(audioUrl)) {
    errors.audioUrl = 'Audio URL must start with https://, http://, or /api/audio/.';
  }

  if (coverUrl.length > BLUEPRINT_LIMITS.SONG_URL_MAX) {
    errors.coverUrl = `Cover URL must be at most ${BLUEPRINT_LIMITS.SONG_URL_MAX} characters.`;
  } else if (!BLUEPRINT_LIMITS.COVER_URL_REGEX.test(coverUrl)) {
    errors.coverUrl = 'Cover URL must start with https://, http://, or /src/assets/images/.';
  }

  return errors;
}

export function validatePlaylistInput(input: {
  name: string;
  description: string;
  coverUrl: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const description = input.description.trim();
  const coverUrl = input.coverUrl.trim();

  if (!name) {
    errors.name = 'Playlist name is required.';
  } else if (name.length > BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX) {
    errors.name = `Playlist name must be at most ${BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX} characters.`;
  }

  if (description.length > BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX) {
    errors.description = `Description must be at most ${BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX} characters.`;
  }

  if (coverUrl.length > BLUEPRINT_LIMITS.SONG_URL_MAX) {
    errors.coverUrl = `Cover URL must be at most ${BLUEPRINT_LIMITS.SONG_URL_MAX} characters.`;
  } else if (!BLUEPRINT_LIMITS.COVER_URL_REGEX.test(coverUrl)) {
    errors.coverUrl = 'Cover URL must start with https://, http://, or /src/assets/images/.';
  }

  return errors;
}

export function calculateTotalDuration(songIds: string[], songMap: Map<string, Song>): number {
  return songIds.reduce((sum, id) => sum + (songMap.get(id)?.duration ?? 0), 0);
}
