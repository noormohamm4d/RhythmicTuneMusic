export const GENRES = [
  'Pop',
  'Hip-Hop/Rap',
  'R&B/Soul',
  'Rock',
  'Electronic',
  'Alternative',
  'Lo-Fi',
  'Jazz',
  'Acoustic',
  'Classical',
  'Soundtrack',
  'Other',
] as const;

export type Genre = (typeof GENRES)[number];

export type RepeatMode = 'off' | 'all' | 'one';

export type SortOption = 'newest' | 'title-asc' | 'artist-asc' | 'duration-asc' | 'duration-desc';

export type ViewKey = 'home' | 'library' | 'playlists' | 'search' | 'upload';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: Genre | string;
  rawGenre?: string;
  artistId?: number;
  collectionId?: number;
  radioReason?: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
  year?: number;
  bpm?: number;
  isCurated?: boolean;
  source?: 'itunes' | 'studio' | 'upload';
  ownerId?: string;
  accentTone?: string;
  createdAtMs?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  songIds: string[];
  isCurated?: boolean;
  ownerId?: string;
  createdAtMs?: number;
}

export interface UploadSongInput {
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  coverUrl: string;
  audioUrl: string;
}

export interface AudioPresetOption {
  id: string;
  label: string;
  url: string;
  duration: number;
  mood: string;
}

export const AUDIO_PRESET_OPTIONS: AudioPresetOption[] = [
  {
    id: 'midnight-echo',
    label: 'Midnight Echo (Lo-Fi Rhodes · 0:28)',
    url: '/api/audio/midnight-echo',
    duration: 28,
    mood: 'Warm rain-soaked electric piano',
  },
  {
    id: 'velvet-horizon',
    label: 'Velvet Horizon (Neo-Soul Chords · 0:30)',
    url: '/api/audio/velvet-horizon',
    duration: 30,
    mood: 'Late twilight groove',
  },
  {
    id: 'analog-bloom',
    label: 'Analog Bloom (Indie Electronic · 0:26)',
    url: '/api/audio/analog-bloom',
    duration: 26,
    mood: 'Plucked modular arpeggio',
  },
  {
    id: 'coastal-drift',
    label: 'Coastal Drift (Acoustic Ambient · 0:32)',
    url: '/api/audio/coastal-drift',
    duration: 32,
    mood: 'Soft dawn harmonics',
  },
  {
    id: 'neon-solstice',
    label: 'Copper Solstice (Synthwave Pulse · 0:28)',
    url: '/api/audio/neon-solstice',
    duration: 28,
    mood: 'Analog bass pulse',
  },
  {
    id: 'brass-meridian',
    label: 'Brass Meridian (Jazz Fusion · 0:26)',
    url: '/api/audio/brass-meridian',
    duration: 26,
    mood: 'Swinging 9th chords',
  },
];

export const COVER_PRESET_OPTIONS = [
  { label: 'No cover (generated vinyl sleeve)', url: '' },
  { label: 'Rain Glass (Lo-Fi)', url: '/src/assets/images/cover_midnight_echo_1796795134270.jpg' },
  { label: 'Twilight Dunes (Neo-Soul)', url: '/src/assets/images/cover_velvet_horizon_1796795135698.jpg' },
  { label: 'Fluted Glass (Electronic)', url: '/src/assets/images/cover_analog_bloom_1796795135033.jpg' },
  { label: 'Basalt Coast (Acoustic)', url: '/src/assets/images/cover_coastal_drift_1796795136750.jpg' },
  { label: 'Copper Arcs (Synthwave)', url: '/src/assets/images/cover_neon_solstice_1796795136559.jpg' },
];
