import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COVER_PRESET_OPTIONS, type Playlist } from '../types/music';
import { validatePlaylistInput } from '../utils/musicLogic';

interface PlaylistModalProps {
  isOpen: boolean;
  editingPlaylist: Playlist | null;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string; coverUrl: string }) => Promise<void>;
}

export function PlaylistModal({
  isOpen,
  editingPlaylist,
  onClose,
  onSubmit,
}: PlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingPlaylist) {
      setName(editingPlaylist.name);
      setDescription(editingPlaylist.description);
      setCoverUrl(editingPlaylist.coverUrl);
    } else {
      setName('');
      setDescription('');
      setCoverUrl('');
    }
    setErrors({});
  }, [isOpen, editingPlaylist]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validatePlaylistInput({ name, description, coverUrl });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      await onSubmit({ name, description, coverUrl });
      onClose();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Unable to save playlist.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#16181F] border border-white/10 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <h2 id="playlist-modal-title" className="font-display text-lg font-semibold text-[#F4F4F6]">
            {editingPlaylist ? 'Edit Playlist' : 'New Playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist modal"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="playlist-name" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
              Playlist Name
            </label>
            <input
              id="playlist-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late Night Focus"
              maxLength={80}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
            />
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="playlist-description" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
              Description
            </label>
            <textarea
              id="playlist-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm beats and acoustic sketches for evening listening."
              maxLength={300}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A] resize-none"
            />
            {errors.description && <p className="mt-1 text-xs text-red-400">{errors.description}</p>}
          </div>

          <div>
            <label htmlFor="playlist-cover-preset" className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
              Cover Artwork
            </label>
            <select
              id="playlist-cover-preset"
              value={
                COVER_PRESET_OPTIONS.some((o) => o.url === coverUrl) ? coverUrl : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setCoverUrl(e.target.value);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0E11] border border-white/12 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#E5953A] mb-2"
            >
              {COVER_PRESET_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.url}>
                  {opt.label}
                </option>
              ))}
              {!COVER_PRESET_OPTIONS.some((o) => o.url === coverUrl) && (
                <option value="__custom__">Custom Image URL</option>
              )}
            </select>

            <input
              id="playlist-cover-url"
              type="url"
              aria-label="Custom playlist cover URL"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="Optional https:// image URL"
              className="w-full px-3.5 py-2 rounded-xl bg-[#0D0E11] border border-white/12 text-xs text-[#F4F4F6] placeholder:text-[#666C7A] focus:outline-none focus:border-[#E5953A]"
            />
            {errors.coverUrl && <p className="mt-1 text-xs text-red-400">{errors.coverUrl}</p>}
          </div>

          {errors.form && <p className="text-xs text-red-400">{errors.form}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#C8CDD8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingPlaylist ? 'Save Changes' : 'Create Playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
