/**
 * Curated RhythmicTunes catalog seed data served by the Express API
 * and also used as deterministic fallback data on the client.
 * Note: Plain URL strings only (never import .jpg files in server-side code).
 */

export interface CatalogSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
  year: number;
  bpm: number;
  isCurated: true;
  accentTone: string;
}

export interface CatalogPlaylist {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  songIds: string[];
  isCurated: true;
}

export const HERO_BANNER_URL = '/src/assets/images/hero_studio_vinyl_1796795134652.jpg';

export const COVER_ART_ASSETS = {
  midnightEcho: '/src/assets/images/cover_midnight_echo_1796795134270.jpg',
  velvetHorizon: '/src/assets/images/cover_velvet_horizon_1796795135698.jpg',
  analogBloom: '/src/assets/images/cover_analog_bloom_1796795135033.jpg',
  coastalDrift: '/src/assets/images/cover_coastal_drift_1796795136750.jpg',
  neonSolstice: '/src/assets/images/cover_neon_solstice_1796795136559.jpg',
} as const;

export const CURATED_SONGS: CatalogSong[] = [
  {
    id: 'cat-midnight-echo',
    title: 'Midnight Echoes',
    artist: 'Sora & The Rainline',
    album: 'Glass Reflections',
    genre: 'Lo-Fi',
    duration: 28,
    coverUrl: COVER_ART_ASSETS.midnightEcho,
    audioUrl: '/api/audio/midnight-echo',
    year: 2026,
    bpm: 82,
    isCurated: true,
    accentTone: '#E5953A',
  },
  {
    id: 'cat-velvet-horizon',
    title: 'Velvet Horizon',
    artist: 'Kairo Sol',
    album: 'Dune Nocturne',
    genre: 'R&B/Soul',
    duration: 30,
    coverUrl: COVER_ART_ASSETS.velvetHorizon,
    audioUrl: '/api/audio/velvet-horizon',
    year: 2025,
    bpm: 92,
    isCurated: true,
    accentTone: '#D4844C',
  },
  {
    id: 'cat-analog-bloom',
    title: 'Analog Bloom',
    artist: 'Nora Vane',
    album: 'Refraction Studies',
    genre: 'Electronic',
    duration: 26,
    coverUrl: COVER_ART_ASSETS.analogBloom,
    audioUrl: '/api/audio/analog-bloom',
    year: 2026,
    bpm: 108,
    isCurated: true,
    accentTone: '#C99A4E',
  },
  {
    id: 'cat-coastal-drift',
    title: 'Coastal Drift',
    artist: 'Elias Ward',
    album: 'Basalt Morning',
    genre: 'Acoustic',
    duration: 32,
    coverUrl: COVER_ART_ASSETS.coastalDrift,
    audioUrl: '/api/audio/coastal-drift',
    year: 2025,
    bpm: 76,
    isCurated: true,
    accentTone: '#7B94A8',
  },
  {
    id: 'cat-neon-solstice',
    title: 'Copper Solstice',
    artist: 'Mirella Pulse',
    album: 'Brutalist Light',
    genre: 'Electronic',
    duration: 28,
    coverUrl: COVER_ART_ASSETS.neonSolstice,
    audioUrl: '/api/audio/neon-solstice',
    year: 2026,
    bpm: 116,
    isCurated: true,
    accentTone: '#E58A3C',
  },
  {
    id: 'cat-amber-tape',
    title: 'Amber Tape Loop',
    artist: 'Sora & The Rainline',
    album: 'Glass Reflections',
    genre: 'Lo-Fi',
    duration: 30,
    coverUrl: COVER_ART_ASSETS.midnightEcho,
    audioUrl: '/api/audio/amber-tape',
    year: 2026,
    bpm: 68,
    isCurated: true,
    accentTone: '#B8844A',
  },
  {
    id: 'cat-brass-meridian',
    title: 'Brass Meridian',
    artist: 'The Quartet Nine',
    album: 'Late Session Vol. II',
    genre: 'Jazz',
    duration: 26,
    coverUrl: '',
    audioUrl: '/api/audio/brass-meridian',
    year: 2024,
    bpm: 104,
    isCurated: true,
    accentTone: '#D69E54',
  },
  {
    id: 'cat-paper-satellites',
    title: 'Paper Satellites',
    artist: 'Luma & Pine',
    album: 'Quiet Frequencies',
    genre: 'Alternative',
    duration: 28,
    coverUrl: '',
    audioUrl: '/api/audio/paper-satellites',
    year: 2025,
    bpm: 98,
    isCurated: true,
    accentTone: '#9A8AB8',
  },
];

export const CURATED_PLAYLISTS: CatalogPlaylist[] = [];
