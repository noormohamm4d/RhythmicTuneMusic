import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, Play, Plus, Trash2, Check } from 'lucide-react';
import type { Playlist, Song } from '../types/music';
import { calculateTotalDuration, formatDuration } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';
import { SongRow } from './SongRow';

interface PlaylistsViewProps {
  playlists: Playlist[];
  userPlaylists: Playlist[];
  allSongs: Song[];
  selectedPlaylistId: string | null;
  currentSong: Song | null;
  isPlaying: boolean;
  onSelectPlaylist: (id: string | null) => void;
  onOpenCreateModal: () => void;
  onOpenEditModal: (playlist: Playlist) => void;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
  onToggleSongInPlaylist: (playlistId: string, songId: string) => Promise<void>;
  onPlayPlaylist: (songs: Song[], startIndex?: number) => void;
}

export function PlaylistsView({
  playlists,
  userPlaylists,
  allSongs,
  selectedPlaylistId,
  currentSong,
  isPlaying,
  onSelectPlaylist,
  onOpenCreateModal,
  onOpenEditModal,
  onDeletePlaylist,
  onToggleSongInPlaylist,
  onPlayPlaylist,
}: PlaylistsViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const songMap = useMemo(() => new Map(allSongs.map((s) => [s.id, s])), [allSongs]);
  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === selectedPlaylistId) ?? null,
    [playlists, selectedPlaylistId],
  );

  if (activePlaylist) {
    const resolvedSongs = activePlaylist.songIds
      .map((id) => songMap.get(id))
      .filter((s): s is Song => Boolean(s));
    const totalSec = calculateTotalDuration(activePlaylist.songIds, songMap);
    const isEditable = !activePlaylist.isCurated;

    return (
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => {
            setConfirmDeleteId(null);
            onSelectPlaylist(null);
          }}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9BA1AE] hover:text-[#F4F4F6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Playlists</span>
        </button>

        {/* Playlist Header */}
        <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end pb-6 border-b border-white/[0.08]">
          <ArtworkCover
            src={activePlaylist.coverUrl}
            title={activePlaylist.name}
            size="xl"
            className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl border border-white/10 shrink-0"
          />
          <div className="space-y-3 min-w-0 flex-1">
            <p className="text-xs font-medium text-[#F2AD58]">
              {activePlaylist.isCurated ? 'Curated Playlist' : 'Personal Playlist'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F6]">
              {activePlaylist.name}
            </h1>
            {activePlaylist.description && (
              <p className="text-sm text-[#9BA1AE] max-w-xl leading-relaxed">
                {activePlaylist.description}
              </p>
            )}
            <p className="text-xs text-[#7D8391] font-mono tabular-nums">
              {resolvedSongs.length} {resolvedSongs.length === 1 ? 'track' : 'tracks'}
              <span aria-hidden="true"> · </span>
              {formatDuration(totalSec)} total
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={resolvedSongs.length === 0}
                onClick={() => onPlayPlaylist(resolvedSongs, 0)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Playlist</span>
              </button>

              {isEditable && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenEditModal(activePlaylist)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/12 text-xs font-medium text-[#F4F4F6] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Playlist</span>
                  </button>

                  {confirmDeleteId === activePlaylist.id ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeletePlaylist(activePlaylist.id);
                          setConfirmDeleteId(null);
                          onSelectPlaylist(null);
                        }}
                        className="px-3.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2.5 rounded-xl text-xs text-[#9BA1AE] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activePlaylist.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/12 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Playlist Tracks */}
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">Tracks</h2>
          {resolvedSongs.length === 0 ? (
            <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#F4F4F6]">This playlist has no tracks yet</p>
              <p className="text-xs text-[#9BA1AE]">
                Add songs from the track picker below to start building your rotation.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {resolvedSongs.map((song, idx) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={idx}
                  isActive={currentSong?.id === song.id}
                  isPlaying={isPlaying}
                  userPlaylists={userPlaylists}
                  onPlay={() => onPlayPlaylist(resolvedSongs, idx)}
                  onRemoveFromCurrentPlaylist={
                    isEditable
                      ? (songId) => {
                          onToggleSongInPlaylist(activePlaylist.id, songId);
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Inline Track Picker for Editable Playlists */}
        {isEditable && (
          <section className="space-y-3 pt-4 border-t border-white/[0.08]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">
                Add Tracks to Playlist
              </h2>
              <p className="text-xs text-[#9BA1AE] mt-0.5">
                Click any song below to add or remove it from {activePlaylist.name}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {allSongs.map((song) => {
                const included = activePlaylist.songIds.includes(song.id);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onToggleSongInPlaylist(activePlaylist.id, song.id)}
                    aria-pressed={included}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      included
                        ? 'bg-[#E5953A]/12 border-[#E5953A]/40'
                        : 'bg-[#14161C] border-white/[0.07] hover:bg-[#191C24]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ArtworkCover
                        src={song.coverUrl}
                        title={song.title}
                        accentTone={song.accentTone}
                        size="sm"
                        className="h-10 w-10 rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F4F4F6] truncate">{song.title}</p>
                        <p className="text-[11px] text-[#9BA1AE] truncate">
                          {song.artist} · {formatDuration(song.duration)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 ${
                        included
                          ? 'bg-[#E5953A] text-[#111215]'
                          : 'bg-white/10 text-[#C8CDD8]'
                      }`}
                    >
                      {included ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F6]">
            Playlists
          </h1>
          <p className="text-xs text-[#9BA1AE] mt-1">
            Create, edit, and organize your personal track rotations.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {/* Your Playlists */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">Your Playlists</h2>
        {userPlaylists.length === 0 ? (
          <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#F4F4F6]">No personal playlists yet</p>
              <p className="text-xs text-[#9BA1AE]">
                Start your first playlist to group tracks for studying, driving, or late-night sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-4 py-2 rounded-lg bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Create First Playlist
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {userPlaylists.map((playlist) => (
              <div
                key={playlist.id}
                className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectPlaylist(playlist.id)}
                  className="group text-left space-y-3 cursor-pointer"
                >
                  <ArtworkCover
                    src={playlist.coverUrl}
                    title={playlist.name}
                    size="lg"
                    className="aspect-square w-full rounded-xl border border-white/[0.06]"
                  />
                  <div>
                    <p className="font-display text-base font-semibold text-[#F4F4F6] group-hover:text-[#F2AD58] truncate transition-colors">
                      {playlist.name}
                    </p>
                    <p className="text-xs text-[#9BA1AE] line-clamp-2 mt-1">
                      {playlist.description || 'Personal playlist'}
                    </p>
                    <p className="text-[11px] text-[#7D8391] font-mono tabular-nums mt-1.5">
                      {playlist.songIds.length}{' '}
                      {playlist.songIds.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onSelectPlaylist(playlist.id)}
                    className="text-xs font-medium text-[#F2AD58] hover:underline cursor-pointer"
                  >
                    Open Playlist
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenEditModal(playlist)}
                      aria-label={`Edit playlist ${playlist.name}`}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(playlist.id)}
                      aria-label={`Delete playlist ${playlist.name}`}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
