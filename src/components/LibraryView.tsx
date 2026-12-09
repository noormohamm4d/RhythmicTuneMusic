import { useMemo, useRef, useState } from 'react';
import { Loader2, Play, Upload } from 'lucide-react';
import { GENRES, type Playlist, type Song, type SortOption, type ViewKey } from '../types/music';
import { filterAndSortSongs } from '../utils/musicLogic';
import { SongRow } from './SongRow';

interface LibraryViewProps {
  songs: Song[];
  userPlaylists: Playlist[];
  currentSong: Song | null;
  isPlaying: boolean;
  genreLoading?: boolean;
  onLoadGenre?: (genre: string) => void;
  onPlaySong: (song: Song, queue?: Song[]) => void;
  onToggleInPlaylist: (playlistId: string, songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onNavigate: (view: ViewKey) => void;
}

const ALL_GENRE_TABS = ['All', ...GENRES];

export function LibraryView({
  songs,
  userPlaylists,
  currentSong,
  isPlaying,
  genreLoading = false,
  onLoadGenre,
  onPlaySong,
  onToggleInPlaylist,
  onDeleteSong,
  onNavigate,
}: LibraryViewProps) {
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const fetchedGenresRef = useRef<Set<string>>(new Set());

  const filteredSongs = useMemo(
    () => filterAndSortSongs(songs, { genre: selectedGenre, sortBy }),
    [songs, selectedGenre, sortBy],
  );

  const handleSelectGenre = (genre: string) => {
    setSelectedGenre(genre);
    if (genre === 'All' || !onLoadGenre) return;
    const countInGenre = songs.filter((s) => s.genre === genre).length;
    if (countInGenre < 6 && !fetchedGenresRef.current.has(genre)) {
      fetchedGenresRef.current.add(genre);
      onLoadGenre(genre);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F6]">
            Music Library
          </h1>
          <p className="text-xs text-[#9BA1AE] mt-1 font-mono tabular-nums inline-flex items-center gap-2">
            <span>
              {filteredSongs.length} of {songs.length} tracks
              {selectedGenre !== 'All' ? ` · ${selectedGenre}` : ''}
            </span>
            {genreLoading && (
              <span className="inline-flex items-center gap-1 text-[#F2AD58]">
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                <span>Loading {selectedGenre}...</span>
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {filteredSongs.length > 0 && (
            <button
              type="button"
              onClick={() => onPlaySong(filteredSongs[0], filteredSongs)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/12 text-[#F4F4F6] hover:bg-white/10 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Song</span>
          </button>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div
          role="group"
          aria-label="Filter songs by genre"
          className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-1 sm:pb-0 min-w-0 flex-1"
        >
          {ALL_GENRE_TABS.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => handleSelectGenre(genre)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#F4F4F6] text-[#111215]'
                    : 'bg-[#16181F] text-[#9BA1AE] hover:text-[#F4F4F6] border border-white/[0.06]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="library-sort" className="text-xs text-[#9BA1AE] whitespace-nowrap">
            Sort by
          </label>
          <select
            id="library-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-1.5 rounded-lg bg-[#16181F] border border-white/12 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#E5953A] cursor-pointer"
          >
            <option value="newest">Newest Added</option>
            <option value="title-asc">Title (A–Z)</option>
            <option value="artist-asc">Artist (A–Z)</option>
            <option value="duration-asc">Duration (Shortest)</option>
            <option value="duration-desc">Duration (Longest)</option>
          </select>
        </div>
      </div>

      {/* Song List Table */}
      {filteredSongs.length === 0 && genreLoading ? (
        <div className="space-y-2" aria-busy="true" aria-label={`Loading ${selectedGenre} songs`}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 p-3 rounded-xl bg-[#14161C] border border-white/[0.05] animate-pulse"
            >
              <div className="h-11 w-11 rounded-lg bg-white/[0.06] shrink-0" />
              <div className="flex-1 space-y-2 min-w-0">
                <div className="h-3.5 w-44 rounded bg-white/[0.08]" />
                <div className="h-3 w-28 rounded bg-white/[0.05]" />
              </div>
              <div className="h-3 w-10 rounded bg-white/[0.05]" />
            </div>
          ))}
        </div>
      ) : filteredSongs.length === 0 ? (
        <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#F4F4F6]">
            No songs match this filter
          </p>
          <p className="text-sm text-[#9BA1AE]">
            Try switching back to all genres, search the global iTunes catalog, or upload a new
            track.
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedGenre('All')}
              className="px-4 py-2 rounded-lg bg-[#E5953A] text-[#111215] text-xs font-semibold hover:bg-[#F2AD58] transition-colors cursor-pointer"
            >
              Show All Genres
            </button>
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-[#F4F4F6] text-xs font-medium transition-colors cursor-pointer"
            >
              Search All Songs
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="hidden md:grid grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_110px_auto] items-center gap-3 px-3 py-2 text-[11px] font-medium text-[#7D8391] border-b border-white/[0.06]">
            <span className="text-center">#</span>
            <span>Title & Artist</span>
            <span>Album & Genre</span>
            <span className="text-right">Duration</span>
            <span className="w-16 text-right">Actions</span>
          </div>

          {filteredSongs.map((song, idx) => (
            <SongRow
              key={song.id}
              song={song}
              index={idx}
              isActive={currentSong?.id === song.id}
              isPlaying={isPlaying}
              userPlaylists={userPlaylists}
              onPlay={(s) => onPlaySong(s, filteredSongs)}
              onToggleInPlaylist={onToggleInPlaylist}
              onDeleteSong={onDeleteSong}
            />
          ))}
        </div>
      )}
    </div>
  );
}
