import { useState } from 'react';
import { Upload } from 'lucide-react';
import {
  AUDIO_PRESET_OPTIONS,
  COVER_PRESET_OPTIONS,
  GENRES,
  type Song,
  type UploadSongInput,
} from '../types/music';
import { formatDuration, validateSongUpload } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';

interface UploadViewProps {
  isSignedIn: boolean;
  onUploadSong: (input: UploadSongInput) => Promise<Song>;
  onUploadSuccess: (song: Song) => void;
}

export function UploadView({ isSignedIn, onUploadSong, onUploadSuccess }: UploadViewProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState<string>('Lo-Fi');
  const [duration, setDuration] = useState<string>('28');
  const [coverUrl, setCoverUrl] = useState<string>('');
  const [audioUrl, setAudioUrl] = useState<string>(AUDIO_PRESET_OPTIONS[0].url);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleAudioPresetChange = (presetUrl: string) => {
    setAudioUrl(presetUrl);
    const preset = AUDIO_PRESET_OPTIONS.find((p) => p.url === presetUrl);
    if (preset) {
      setDuration(String(preset.duration));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDuration = Number(duration);
    const payload: UploadSongInput = {
      title,
      artist,
      album,
      genre,
      duration: parsedDuration,
      coverUrl,
      audioUrl,
    };

    const validation = validateSongUpload(payload);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const created = await onUploadSong(payload);
      setTitle('');
      setArtist('');
      setAlbum('');
      setDuration('28');
      setCoverUrl('');
      setAudioUrl(AUDIO_PRESET_OPTIONS[0].url);
      onUploadSuccess(created);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to upload song metadata.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const previewDuration = Number(duration) > 0 ? Number(duration) : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F6]">
          Upload Song Metadata
        </h1>
        <p className="text-xs text-[#9BA1AE] mt-1">
          {isSignedIn
            ? 'New tracks are validated via the Express API and synced to your Firestore library.'
            : 'Add tracks to your browser library immediately, or sign in with Google for cloud sync.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)] gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="upload-title" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
                Song Title
              </label>
              <input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sunset Cassette"
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
              />
              {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="upload-artist" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
                Artist
              </label>
              <input
                id="upload-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Mira Solis"
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
              />
              {errors.artist && <p className="mt-1 text-xs text-red-400">{errors.artist}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="upload-album" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
                Album
              </label>
              <input
                id="upload-album"
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Evening Tapes"
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
              />
              {errors.album && <p className="mt-1 text-xs text-red-400">{errors.album}</p>}
            </div>

            <div>
              <label htmlFor="upload-genre" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
                Genre
              </label>
              <select
                id="upload-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#E5953A]"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {errors.genre && <p className="mt-1 text-xs text-red-400">{errors.genre}</p>}
            </div>

            <div>
              <label htmlFor="upload-duration" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
                Duration (seconds)
              </label>
              <input
                id="upload-duration"
                type="number"
                min={1}
                max={7200}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm font-mono tabular-nums text-[#F4F4F6] focus:outline-none focus:border-[#E5953A]"
              />
              {errors.duration && <p className="mt-1 text-xs text-red-400">{errors.duration}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="upload-audio-preset" className="block text-xs font-medium text-[#C8CDD8]">
              Studio Audio Stream or Custom Audio URL
            </label>
            <select
              id="upload-audio-preset"
              value={
                AUDIO_PRESET_OPTIONS.some((o) => o.url === audioUrl) ? audioUrl : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  handleAudioPresetChange(e.target.value);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#E5953A]"
            >
              {AUDIO_PRESET_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.url}>
                  {opt.label}
                </option>
              ))}
              {!AUDIO_PRESET_OPTIONS.some((o) => o.url === audioUrl) && (
                <option value="__custom__">Custom Audio URL</option>
              )}
            </select>

            <input
              id="upload-audio-url"
              type="text"
              aria-label="Audio URL"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder="https://example.com/track.mp3 or /api/audio/midnight-echo"
              className="w-full px-3.5 py-2 rounded-xl bg-[#0D0E11] border border-white/12 text-xs font-mono text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
            />
            {errors.audioUrl && <p className="mt-1 text-xs text-red-400">{errors.audioUrl}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="upload-cover-preset" className="block text-xs font-medium text-[#C8CDD8]">
              Album Artwork (Optional)
            </label>
            <select
              id="upload-cover-preset"
              value={
                COVER_PRESET_OPTIONS.some((o) => o.url === coverUrl) ? coverUrl : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setCoverUrl(e.target.value);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#E5953A]"
            >
              {COVER_PRESET_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.url}>
                  {opt.label}
                </option>
              ))}
              {!COVER_PRESET_OPTIONS.some((o) => o.url === coverUrl) && (
                <option value="__custom__">Custom Cover Image URL</option>
              )}
            </select>

            <input
              id="upload-cover-url"
              type="text"
              aria-label="Album art URL"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://example.com/cover.jpg"
              className="w-full px-3.5 py-2 rounded-xl bg-[#0D0E11] border border-white/12 text-xs font-mono text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
            />
            {errors.coverUrl && <p className="mt-1 text-xs text-red-400">{errors.coverUrl}</p>}
          </div>

          {errors.form && <p className="text-xs text-red-400">{errors.form}</p>}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{submitting ? 'Uploading...' : 'Add Song to Library'}</span>
            </button>
          </div>
        </form>

        {/* Live Sleeve Preview */}
        <aside className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-5 space-y-4">
          <p className="text-xs font-medium text-[#9BA1AE]">Track Preview</p>
          <ArtworkCover
            src={coverUrl}
            title={title || 'Untitled Track'}
            size="lg"
            className="aspect-square w-full rounded-xl border border-white/[0.08]"
          />
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold text-[#F4F4F6] truncate">
              {title.trim() || 'Untitled Track'}
            </p>
            <p className="text-xs text-[#9BA1AE] truncate">
              {artist.trim() || 'Artist Name'} · {album.trim() || 'Album'}
            </p>
            <p className="text-xs text-[#7D8391] font-mono tabular-nums pt-0.5">
              {genre} · {formatDuration(previewDuration)}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
