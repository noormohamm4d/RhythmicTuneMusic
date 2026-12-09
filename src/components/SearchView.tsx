import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import type { Playlist, Song } from '../types/music';
import { searchLibrary } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';
import { SongRow } from './SongRow';

interface SearchViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  songs: Song[];
  playlists: Playlist[];
  userPlaylists: Playlist[];
  currentSong: Song | null;
  isPlaying: boolean;
  onPlayRadio: (song: Song) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onToggleInPlaylist: (playlistId: string, songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onRegisterSongs: (songs: Song[]) => void;
}

const QUICK_TERMS = [
  'The Weeknd',
  'Daft Punk',
  'Coldplay',
  'Arijit Singh',
  'Billie Eilish',
  'Lo-Fi Chill',
];

export function SearchView({
  query,
  onQueryChange,
  songs,
  playlists,
  userPlaylists,
  currentSong,
  isPlaying,
  onPlayRadio,
  onOpenPlaylist,
  onToggleInPlaylist,
  onDeleteSong,
  onRegisterSongs,
}: SearchViewProps) {
  const [remoteSongs, setRemoteSongs] = useState<Song[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const trimmed = query.trim();
  const hasQuery = trimmed.length > 0;

  useEffect(() => {
    if (trimmed.length < 2) {
      setRemoteSongs([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/itunes/search?q=${encodeURIComponent(trimmed)}&limit=30`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error('Catalog search temporarily unavailable.');
        }
        const data = await res.json();
        const fetched = Array.isArray(data.songs) ? (data.songs as Song[]) : [];
        setRemoteSongs(fetched);
        if (fetched.length > 0) {
          onRegisterSongs(fetched);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setRemoteSongs([]);
        setSearchError('Could not reach the iTunes catalog right now. Showing library matches.');
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, onRegisterSongs]);

  const localResults = useMemo(
    () => searchLibrary(songs, playlists, query),
    [songs, playlists, query],
  );

  const mergedSongs = useMemo(() => {
    const seen = new Set<string>();
    const combined: Song[] = [];
    // Show user uploads & local matches first, then global iTunes search results
    for (const s of [...localResults.songs, ...remoteSongs]) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        combined.push(s);
      }
    }
    return combined;
  }, [localResults.songs, remoteSongs]);

  const totalHits = mergedSongs.length + localResults.playlists.length;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F6]">
            Search All Songs
          </h1>
          <p className="text-xs text-[#9BA1AE] mt-1">
            Search millions of tracks from the Apple iTunes catalog alongside your playlists and
            uploads
          </p>
        </div>

        <div className="relative max-w-2xl">
          <label htmlFor="global-search-input" className="sr-only">
            Search any song, artist, album, or playlist
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#7D8391] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search any song, artist, album, or playlist..."
            className="w-full pl-11 pr-10 py-3 rounded-xl bg-[#15171E] border border-white/12 text-sm text-[#F4F4F6] placeholder:text-[#6D7382] focus:outline-none focus:border-[#E5953A]"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Search Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#7D8391]">Try searching:</span>
          {QUICK_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => onQueryChange(term)}
              className="px-3 py-1 rounded-lg bg-[#15171E] border border-white/[0.08] text-xs text-[#C8CDD8] hover:text-[#F4F4F6] hover:border-white/20 transition-colors cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {searchError && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-[#1A1D25] border border-white/10 text-xs text-[#C8CDD8]"
        >
          {searchError}
        </div>
      )}

      {!hasQuery ? (
        <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-10 text-center space-y-2">
          <p className="font-display text-lg font-semibold text-[#F4F4F6]">
            Explore millions of songs instantly
          </p>
          <p className="text-sm text-[#9BA1AE] max-w-md mx-auto">
            Type any artist, track title, or album above to stream previews from the Apple iTunes
            catalog and add favorites directly into your playlists.
          </p>
        </div>
      ) : searching && totalHits === 0 ? (
        <div className="space-y-3" aria-busy="true" aria-label="Searching catalog">
          <div className="flex items-center gap-2 text-xs text-[#9BA1AE]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5953A]" aria-hidden="true" />
            <span>Searching iTunes catalog for &ldquo;{trimmed}&rdquo;...</span>
          </div>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 p-3 rounded-xl bg-[#14161C] border border-white/[0.05] animate-pulse"
            >
              <div className="h-11 w-11 rounded-lg bg-white/[0.06] shrink-0" />
              <div className="flex-1 space-y-2 min-w-0">
                <div className="h-3.5 w-48 max-w-full rounded bg-white/[0.08]" />
                <div className="h-3 w-32 rounded bg-white/[0.05]" />
              </div>
              <div className="h-3 w-10 rounded bg-white/[0.05]" />
            </div>
          ))}
        </div>
      ) : totalHits === 0 ? (
        <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#F4F4F6]">
            No matches for &ldquo;{trimmed}&rdquo;
          </p>
          <p className="text-sm text-[#9BA1AE]">
            Try searching a different artist name, song title, or album.
          </p>
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F4F4F6] transition-colors cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Matched Songs */}
          {mergedSongs.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">Songs</h2>
                  <p className="text-xs text-[#7D8391] mt-0.5">
                    Playing any song queues a balanced mix of the same album, artist, and vibe
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#9BA1AE] inline-flex items-center gap-2">
                  {searching && (
                    <Loader2 className="w-3 h-3 animate-spin text-[#E5953A]" aria-hidden="true" />
                  )}
                  <span>
                    {mergedSongs.length} {mergedSongs.length === 1 ? 'result' : 'results'}
                  </span>
                </span>
              </div>
              <div className="space-y-1">
                {mergedSongs.map((song, idx) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    index={idx}
                    isActive={currentSong?.id === song.id}
                    isPlaying={isPlaying}
                    userPlaylists={userPlaylists}
                    onPlay={(s) => onPlayRadio(s)}
                    onToggleInPlaylist={onToggleInPlaylist}
                    onDeleteSong={onDeleteSong}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Matched Playlists */}
          {localResults.playlists.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">Playlists</h2>
                <span className="font-mono text-xs tabular-nums text-[#9BA1AE]">
                  {localResults.playlists.length}{' '}
                  {localResults.playlists.length === 1 ? 'result' : 'results'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {localResults.playlists.map((playlist) => (
                  <button
                    key={playlist.id}
                    type="button"
                    onClick={() => onOpenPlaylist(playlist.id)}
                    className="group flex items-center gap-3.5 p-3 rounded-xl bg-[#14161C] border border-white/[0.08] hover:border-white/20 text-left transition-colors cursor-pointer"
                  >
                    <ArtworkCover
                      src={playlist.coverUrl}
                      title={playlist.name}
                      size="md"
                      className="h-14 w-14 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-[#F4F4F6] group-hover:text-[#F2AD58] truncate transition-colors">
                        {playlist.name}
                      </p>
                      <p className="text-xs text-[#9BA1AE] line-clamp-1 mt-0.5">
                        {playlist.description || 'Personal playlist'}
                      </p>
                      <p className="text-[11px] text-[#7D8391] font-mono tabular-nums mt-0.5">
                        {playlist.songIds.length} tracks
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
