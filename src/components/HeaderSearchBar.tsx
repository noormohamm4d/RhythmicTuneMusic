import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, Play, Search, X } from 'lucide-react';
import type { Playlist, Song } from '../types/music';
import { searchLibrary } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';

interface HeaderSearchBarProps {
  songs: Song[];
  playlists: Playlist[];
  onPlayRadio: (song: Song) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onRegisterSongs: (songs: Song[]) => void;
  onSubmitFullSearch: (query: string) => void;
}

export function HeaderSearchBar({
  songs,
  playlists,
  onPlayRadio,
  onOpenPlaylist,
  onRegisterSongs,
  onSubmitFullSearch,
}: HeaderSearchBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [remoteSongs, setRemoteSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const trimmed = query.trim();

  // Close popover on outside click or Escape key
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Live debounced Apple iTunes quick search
  useEffect(() => {
    if (trimmed.length < 2) {
      setRemoteSongs([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/itunes/search?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error('Quick search failed');
        const data = await res.json();
        const fetched = Array.isArray(data.songs) ? (data.songs as Song[]) : [];
        setRemoteSongs(fetched);
        if (fetched.length > 0) {
          onRegisterSongs(fetched);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setRemoteSongs([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, onRegisterSongs]);

  const localHits = useMemo(
    () => searchLibrary(songs, playlists, query),
    [songs, playlists, query],
  );

  const mergedSongs = useMemo(() => {
    const seen = new Set<string>();
    const out: Song[] = [];
    for (const s of [...localHits.songs, ...remoteSongs]) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        out.push(s);
      }
      if (out.length >= 6) break;
    }
    return out;
  }, [localHits.songs, remoteSongs]);

  const matchedPlaylists = localHits.playlists.slice(0, 3);
  const showDropdown = open && trimmed.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    setOpen(false);
    setQuery('');
    onSubmitFullSearch(trimmed);
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md min-w-0">
      <form onSubmit={handleSubmit} role="search" className="relative w-full">
        <label htmlFor="header-quick-search" className="sr-only">
          Search any song, artist, or playlist
        </label>
        <Search
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#7D8391] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          id="header-quick-search"
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search any song, artist, or playlist..."
          autoComplete="off"
          className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#15171E] border border-white/[0.08] text-xs text-[#F4F4F6] placeholder:text-[#6D7382] focus:outline-none focus:border-[#E5953A]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setRemoteSongs([]);
              setOpen(false);
            }}
            aria-label="Clear quick search"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md flex items-center justify-center text-[#9BA1AE] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {showDropdown && (
        <div
          aria-label="Quick search results"
          className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-[#14161D] border border-white/12 shadow-2xl overflow-hidden z-50"
        >
          {loading && mergedSongs.length === 0 && matchedPlaylists.length === 0 ? (
            <div className="px-4 py-5 flex items-center gap-2 text-xs text-[#9BA1AE]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5953A]" aria-hidden="true" />
              <span>Searching catalog for &ldquo;{trimmed}&rdquo;...</span>
            </div>
          ) : mergedSongs.length === 0 && matchedPlaylists.length === 0 ? (
            <div className="px-4 py-5 text-xs text-[#9BA1AE]">
              No quick matches for &ldquo;{trimmed}&rdquo;. Press Enter to view full search.
            </div>
          ) : (
            <div className="max-h-[380px] overflow-y-auto divide-y divide-white/[0.06]">
              {mergedSongs.length > 0 && (
                <div className="p-2 space-y-0.5">
                  <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-medium text-[#7D8391]">
                    <span>Songs</span>
                    {loading && (
                      <Loader2 className="w-3 h-3 animate-spin text-[#E5953A]" aria-hidden="true" />
                    )}
                  </div>
                  {mergedSongs.map((song) => (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() => {
                        onPlayRadio(song);
                        setOpen(false);
                        setQuery('');
                      }}
                      className="group w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                    >
                      <ArtworkCover
                        src={song.coverUrl}
                        title={song.title}
                        accentTone={song.accentTone}
                        size="sm"
                        className="h-9 w-9 rounded-lg shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#F4F4F6] group-hover:text-[#F2AD58] truncate transition-colors">
                          {song.title}
                        </p>
                        <p className="text-[11px] text-[#9BA1AE] truncate">
                          {song.artist} · {song.album}
                        </p>
                      </div>
                      <span className="h-7 w-7 rounded-full bg-[#E5953A]/15 text-[#F2AD58] group-hover:bg-[#E5953A] group-hover:text-[#111215] flex items-center justify-center shrink-0 transition-colors">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedPlaylists.length > 0 && (
                <div className="p-2 space-y-0.5">
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#7D8391]">Playlists</p>
                  {matchedPlaylists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onOpenPlaylist(pl.id);
                        setOpen(false);
                        setQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[#F4F4F6] truncate">{pl.name}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[#7D8391] shrink-0">
                        {pl.songIds.length} tracks
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setQuery('');
              onSubmitFullSearch(trimmed);
            }}
            className="w-full px-4 py-2.5 bg-[#101218] hover:bg-[#191C25] border-t border-white/[0.08] flex items-center justify-between text-xs font-medium text-[#F2AD58] transition-colors cursor-pointer"
          >
            <span className="truncate">See all results for &ldquo;{trimmed}&rdquo;</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
