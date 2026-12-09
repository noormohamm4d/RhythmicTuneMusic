import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTotalDuration,
  filterAndSortSongs,
  formatDuration,
  getNextTrackIndex,
  getPrevTrackIndex,
  searchLibrary,
  validatePlaylistInput,
  validateSongUpload,
} from './musicLogic';
import {
  buildBalancedRadioQueue,
  extractPrimaryArtist,
  inferVibeSearchQuery,
  normalizeBaseTitle,
  normalizeItunesGenre,
} from '../../server/itunesService';
import type { Playlist, Song } from '../types/music';

const TEST_SONGS: Song[] = [
  {
    id: 'track-1',
    title: 'Evening Rain',
    artist: 'Studio One',
    album: 'Session Alpha',
    genre: 'Lo-Fi',
    duration: 28,
    coverUrl: '/src/assets/images/sample.jpg',
    audioUrl: '/api/audio/midnight-echo',
    createdAtMs: 200,
  },
  {
    id: 'track-2',
    title: 'Analog Study',
    artist: 'Studio Two',
    album: 'Session Beta',
    genre: 'Electronic',
    duration: 26,
    coverUrl: '',
    audioUrl: '/api/audio/analog-bloom',
    createdAtMs: 300,
  },
  {
    id: 'track-3',
    title: 'Copper Pulse',
    artist: 'Studio Three',
    album: 'Session Gamma',
    genre: 'Pop',
    duration: 195,
    coverUrl: '',
    audioUrl: '/api/audio/neon-solstice',
    createdAtMs: 100,
  },
];

const TEST_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-1',
    name: 'Focus Rotation',
    description: 'Lo-Fi study sessions',
    coverUrl: '',
    songIds: ['track-1', 'track-2'],
  },
];

test('formatDuration handles positive, zero, and invalid numbers', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(28), '0:28');
  assert.equal(formatDuration(195), '3:15');
  assert.equal(formatDuration(-5), '0:00');
  assert.equal(formatDuration(Number.NaN), '0:00');
});

test('filterAndSortSongs filters by genre and sorts correctly', () => {
  const lofi = filterAndSortSongs(TEST_SONGS, { genre: 'Lo-Fi' });
  assert.equal(lofi.length, 1);
  assert.equal(lofi[0].id, 'track-1');

  const byTitle = filterAndSortSongs(TEST_SONGS, { sortBy: 'title-asc' });
  assert.deepEqual(
    byTitle.map((s) => s.title),
    ['Analog Study', 'Copper Pulse', 'Evening Rain'],
  );

  const byDurDesc = filterAndSortSongs(TEST_SONGS, { sortBy: 'duration-desc' });
  assert.equal(byDurDesc[0].id, 'track-3');

  const byNewest = filterAndSortSongs(TEST_SONGS, { sortBy: 'newest' });
  assert.equal(byNewest[0].id, 'track-2');
});

test('searchLibrary matches across songs and playlists', () => {
  const found = searchLibrary(TEST_SONGS, TEST_PLAYLISTS, 'lo-fi');
  assert.equal(found.songs.length, 1);
  assert.equal(found.playlists.length, 1);

  const blank = searchLibrary(TEST_SONGS, TEST_PLAYLISTS, '   ');
  assert.equal(blank.songs.length, 0);
  assert.equal(blank.playlists.length, 0);
});

test('getNextTrackIndex handles repeat, shuffle, and autoplay rules', () => {
  assert.equal(
    getNextTrackIndex({ queueLength: 3, currentIndex: 0, shuffle: false, repeatMode: 'off' }),
    1,
  );
  assert.equal(
    getNextTrackIndex({
      queueLength: 3,
      currentIndex: 2,
      shuffle: false,
      repeatMode: 'off',
      fromTrackEnd: true,
      autoplay: true,
    }),
    null,
  );
  assert.equal(
    getNextTrackIndex({
      queueLength: 3,
      currentIndex: 0,
      shuffle: false,
      repeatMode: 'off',
      fromTrackEnd: true,
      autoplay: false,
    }),
    null,
  );
  assert.equal(
    getNextTrackIndex({
      queueLength: 3,
      currentIndex: 1,
      shuffle: false,
      repeatMode: 'one',
      fromTrackEnd: true,
    }),
    1,
  );
  assert.equal(
    getNextTrackIndex({
      queueLength: 3,
      currentIndex: 2,
      shuffle: false,
      repeatMode: 'all',
      fromTrackEnd: true,
    }),
    0,
  );
  const shuffled = getNextTrackIndex({
    queueLength: 3,
    currentIndex: 1,
    shuffle: true,
    repeatMode: 'off',
    randomValue: 0.5,
  });
  assert.notEqual(shuffled, 1);
});

test('getPrevTrackIndex wraps cleanly', () => {
  assert.equal(getPrevTrackIndex(3, 0), 2);
  assert.equal(getPrevTrackIndex(3, 2), 1);
  assert.equal(getPrevTrackIndex(0, 0), null);
});

test('validateSongUpload rejects empty fields and disallowed URL schemes', () => {
  const bad = validateSongUpload({
    title: '',
    artist: '',
    album: '',
    genre: 'Unknown',
    duration: 0,
    coverUrl: 'javascript:alert(1)',
    audioUrl: 'data:text/plain,bad',
  });
  assert.ok(bad.title);
  assert.ok(bad.artist);
  assert.ok(bad.album);
  assert.ok(bad.genre);
  assert.ok(bad.duration);
  assert.ok(bad.coverUrl);
  assert.ok(bad.audioUrl);

  const ok = validateSongUpload({
    title: 'New Track',
    artist: 'Creator',
    album: 'Single',
    genre: 'Pop',
    duration: 180,
    coverUrl: '',
    audioUrl: '/api/audio/neon-solstice',
  });
  assert.deepEqual(ok, {});
});

test('normalizeItunesGenre maps Apple iTunes primaryGenreName values cleanly', () => {
  assert.equal(normalizeItunesGenre('Pop'), 'Pop');
  assert.equal(normalizeItunesGenre('Hip-Hop/Rap'), 'Hip-Hop/Rap');
  assert.equal(normalizeItunesGenre('R&B/Soul'), 'R&B/Soul');
  assert.equal(normalizeItunesGenre('Dance'), 'Electronic');
  assert.equal(normalizeItunesGenre('Bollywood'), 'Soundtrack');
  assert.equal(normalizeItunesGenre('Indie Rock'), 'Rock');
  assert.equal(normalizeItunesGenre(''), 'Other');
});

test('validatePlaylistInput validates playlist fields', () => {
  const bad = validatePlaylistInput({
    name: '',
    description: 'desc',
    coverUrl: 'javascript:void(0)',
  });
  assert.ok(bad.name);
  assert.ok(bad.coverUrl);

  const ok = validatePlaylistInput({
    name: 'Morning Acoustic',
    description: 'Calm tracks',
    coverUrl: '/src/assets/images/cover_coastal_drift_1796795136750.jpg',
  });
  assert.deepEqual(ok, {});
});

test('calculateTotalDuration sums durations of existing tracks', () => {
  const map = new Map(TEST_SONGS.map((s) => [s.id, s]));
  assert.equal(calculateTotalDuration(['track-1', 'track-2', 'missing'], map), 54);
});

test('extractPrimaryArtist, normalizeBaseTitle, and inferVibeSearchQuery detect language and vibe', () => {
  assert.equal(extractPrimaryArtist('Arijit Singh & Shreya Ghoshal'), 'Arijit Singh');
  assert.equal(extractPrimaryArtist('Daft Punk, Pharrell Williams'), 'Daft Punk');
  assert.equal(normalizeBaseTitle('Yellow (Acoustic Version)'), 'yellow');
  assert.equal(normalizeBaseTitle('Kesariya (From "Brahmastra") - Single'), 'kesariya');

  const bollywood = inferVibeSearchQuery({
    title: 'Kesariya',
    artist: 'Arijit Singh',
    album: 'Brahmastra (Original Motion Picture Soundtrack)',
    genre: 'Soundtrack',
    rawGenre: 'Bollywood',
  });
  assert.equal(bollywood.term, 'Bollywood hits');

  const tamil = inferVibeSearchQuery({
    title: 'Why This Kolaveri Di',
    artist: 'Dhanush',
    album: '3 (Tamil)',
    genre: 'Soundtrack',
    rawGenre: 'Tamil',
  });
  assert.equal(tamil.term, 'Tamil cinema hits');

  const rock = inferVibeSearchQuery({
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    album: 'A Night at the Opera',
    genre: 'Rock',
    rawGenre: 'Rock',
  });
  assert.equal(rock.term, 'classic rock hits');
});

test('buildBalancedRadioQueue prioritizes same album/movie then interleaves artist and similar vibe without duplicates', () => {
  const seed = {
    id: 'seed-1',
    title: 'Yellow',
    artist: 'Coldplay',
    album: 'Parachutes',
  };

  const radio = buildBalancedRadioQueue({
    seed,
    sameAlbum: [
      { id: 'seed-1', title: 'Yellow', artist: 'Coldplay', album: 'Parachutes' },
      { id: 'alb-remix', title: 'Yellow (Live Acoustic)', artist: 'Coldplay', album: 'Parachutes' },
      { id: 'alb-1', title: 'Sparks', artist: 'Coldplay', album: 'Parachutes' },
      { id: 'alb-2', title: 'Shiver', artist: 'Coldplay', album: 'Parachutes' },
      { id: 'alb-3', title: 'Trouble', artist: 'Coldplay', album: 'Parachutes' },
    ],
    sameArtist: [
      { id: 'art-1', title: 'Viva La Vida', artist: 'Coldplay', album: 'Viva La Vida' },
      { id: 'art-2', title: 'Clocks', artist: 'Coldplay', album: 'A Rush of Blood' },
    ],
    similarVibe: [
      { id: 'vibe-1', title: 'Creep', artist: 'Radiohead', album: 'Pablo Honey' },
      { id: 'vibe-2', title: 'Mr. Brightside', artist: 'The Killers', album: 'Hot Fuss' },
      { id: 'vibe-3', title: 'No Surprises', artist: 'Radiohead', album: 'OK Computer' },
    ],
    vibeLabel: 'Similar Alternative vibe',
    maxTracks: 8,
  });

  // Seed and seed's acoustic remix must be excluded
  assert.equal(radio.some((s) => s.id === 'seed-1' || s.id === 'alb-remix'), false);

  // First 2 tracks come from same album/movie
  assert.equal(radio[0].id, 'alb-1');
  assert.equal(radio[0].radioReason, 'Same album');
  assert.equal(radio[1].id, 'alb-2');
  assert.equal(radio[1].radioReason, 'Same album');

  // Then interleaved: artist -> vibe -> remaining album -> vibe
  assert.equal(radio[2].id, 'art-1');
  assert.equal(radio[2].radioReason, 'More by Coldplay');
  assert.equal(radio[3].id, 'vibe-1');
  assert.equal(radio[3].radioReason, 'Similar Alternative vibe');
  assert.equal(radio[4].id, 'alb-3');
  assert.equal(radio[5].id, 'vibe-2');
});
