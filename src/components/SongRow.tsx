import { useState } from 'react';
import { ListPlus, Pause, Play, Trash2, Check } from 'lucide-react';
import type { Playlist, Song } from '../types/music';
import { formatDuration } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';

interface SongRowProps {
  song: Song;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  userPlaylists: Playlist[];
  onPlay: (song: Song) => void;
  onToggleInPlaylist?: (playlistId: string, songId: string) => void;
  onDeleteSong?: (songId: string) => void;
  onRemoveFromCurrentPlaylist?: (songId: string) => void;
}

export function SongRow({
  song,
  index,
  isActive,
  isPlaying,
  userPlaylists,
  onPlay,
  onToggleInPlaylist,
  onDeleteSong,
  onRemoveFromCurrentPlaylist,
}: SongRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className={`group relative grid grid-cols-[auto_1fr_auto] md:grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_110px_auto] items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 ${
        isActive ? 'bg-[#1D2028]' : 'hover:bg-[#171920]'
      }`}
    >
      {/* Track index / Play button */}
      <div className="flex items-center justify-center w-10">
        <button
          type="button"
          onClick={() => onPlay(song)}
          aria-label={isActive && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
          className={`h-9 w-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isActive
              ? 'bg-[#E5953A] text-[#111215]'
              : 'text-[#9BA1AE] hover:text-[#F4F4F6] hover:bg-white/10'
          }`}
        >
          {isActive && isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : isActive ? (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          ) : (
            <>
              <span className="font-mono text-xs tabular-nums group-hover:hidden">
                {String(index + 1).padStart(2, '0')}
              </span>
              <Play className="w-4 h-4 fill-current ml-0.5 hidden group-hover:block" />
            </>
          )}
        </button>
      </div>

      {/* Cover + Title + Artist */}
      <div className="flex items-center gap-3 min-w-0">
        <ArtworkCover
          src={song.coverUrl}
          title={song.title}
          accentTone={song.accentTone}
          size="sm"
          className="h-11 w-11 rounded-lg shrink-0 border border-white/[0.06]"
        />
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onPlay(song)}
            className={`block max-w-full text-left text-sm font-medium truncate cursor-pointer transition-colors ${
              isActive ? 'text-[#F2AD58]' : 'text-[#F4F4F6] hover:text-[#F2AD58]'
            }`}
          >
            {song.title}
          </button>
          <p className="text-xs text-[#9BA1AE] truncate">
            <span>{song.artist}</span>
            <span className="md:hidden" aria-hidden="true"> · </span>
            <span className="md:hidden">{song.genre}</span>
          </p>
        </div>
      </div>

      {/* Album & Genre (Desktop unboxed metadata) */}
      <div className="hidden md:block min-w-0 text-xs text-[#9BA1AE] truncate">
        <span className="text-[#C8CDD8]">{song.album}</span>
        <span aria-hidden="true"> · </span>
        <span>{song.genre}</span>
      </div>

      {/* Duration */}
      <div className="hidden md:block text-right font-mono text-xs tabular-nums text-[#9BA1AE]">
        {formatDuration(song.duration)}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1">
        <span className="md:hidden font-mono text-xs tabular-nums text-[#9BA1AE] mr-1">
          {formatDuration(song.duration)}
        </span>

        {onToggleInPlaylist && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`Add ${song.title} to playlist`}
              aria-expanded={menuOpen}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-[#F4F4F6] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ListPlus className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label={`Playlists for ${song.title}`}
                className="absolute right-0 top-10 z-30 w-56 rounded-xl bg-[#1A1C23] border border-white/12 shadow-xl p-1.5"
              >
                <div className="px-2.5 py-1.5 text-xs font-medium text-[#9BA1AE] border-b border-white/[0.06] mb-1">
                  Add to playlist
                </div>
                {userPlaylists.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-[#9BA1AE]">
                    Create a playlist in the Playlists tab first.
                  </p>
                ) : (
                  userPlaylists.map((pl) => {
                    const included = pl.songIds.includes(song.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onToggleInPlaylist(pl.id, song.id);
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs text-[#F4F4F6] hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <span className="truncate">{pl.name}</span>
                        {included && <Check className="w-3.5 h-3.5 text-[#F2AD58] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {onRemoveFromCurrentPlaylist && (
          <button
            type="button"
            onClick={() => onRemoveFromCurrentPlaylist(song.id)}
            aria-label={`Remove ${song.title} from playlist`}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        {!song.isCurated && onDeleteSong && (
          <button
            type="button"
            onClick={() => onDeleteSong(song.id)}
            aria-label={`Delete uploaded song ${song.title}`}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
