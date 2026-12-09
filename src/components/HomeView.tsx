import { ArrowRight, Pause, Play, Plus } from 'lucide-react';
import type { Playlist, Song, ViewKey } from '../types/music';
import { formatDuration } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';

interface HomeViewProps {
  heroBannerUrl: string;
  songs: Song[];
  playlists: Playlist[];
  currentSong: Song | null;
  isPlaying: boolean;
  onPlaySong: (song: Song, queue?: Song[]) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onCreatePlaylist: () => void;
  onNavigate: (view: ViewKey) => void;
}

export function HomeView({
  heroBannerUrl,
  songs,
  playlists,
  currentSong,
  isPlaying,
  onPlaySong,
  onOpenPlaylist,
  onCreatePlaylist,
  onNavigate,
}: HomeViewProps) {
  const featuredTracks = songs.slice(0, 6);
  const featuredPlaylists = playlists.slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Hero Spotlight (Single Dominant Focal Anchor) */}
      <section className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#14161C] min-h-[280px] md:min-h-[320px] flex items-end">
        <img
          src={heroBannerUrl}
          alt="Warm studio listening room with vinyl turntable and analog monitors"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#0D0E11]/55 md:bg-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0D0E11]/95 via-[#0D0E11]/75 to-[#0D0E11]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0D0E11]/90 via-transparent to-transparent"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-xl space-y-4">
          <p className="text-xs font-medium text-[#F2AD58] tracking-wide">
            Live Apple iTunes Catalog · {songs.length} Tracks Loaded
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[#F4F4F6] leading-[1.1]"
            style={{ textWrap: 'balance' }}
          >
            Millions of songs, ready whenever you press play.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#C8CDD8] leading-relaxed max-w-md">
            Discover trending tracks from the iTunes catalog, search any artist worldwide, build
            playlists, and upload your own music.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (songs.length > 0) {
                  onPlaySong(songs[0], songs);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Featured Session</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#F4F4F6] text-sm font-medium backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Search All Songs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Quick Picks Grid */}
      <section aria-labelledby="home-tracks-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 id="home-tracks-heading" className="font-display text-xl font-semibold text-[#F4F4F6]">
              Quick Picks
            </h2>
            <p className="text-xs text-[#9BA1AE] mt-0.5">
              Popular tracks from iTunes and your latest uploads
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-xs font-medium text-[#F2AD58] hover:underline cursor-pointer whitespace-nowrap"
          >
            View all songs
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredTracks.map((song) => {
            const active = currentSong?.id === song.id;
            return (
              <div
                key={song.id}
                className={`group flex items-center gap-3.5 p-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#1B1E26] border-[#E5953A]/40'
                    : 'bg-[#14161C] border-white/[0.07] hover:bg-[#191C24]'
                }`}
              >
                <div className="relative shrink-0">
                  <ArtworkCover
                    src={song.coverUrl}
                    title={song.title}
                    accentTone={song.accentTone}
                    size="md"
                    className="h-16 w-16 rounded-lg border border-white/[0.06]"
                  />
                  <button
                    type="button"
                    onClick={() => onPlaySong(song, songs)}
                    aria-label={active && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                    className={`absolute inset-0 flex items-center justify-center rounded-lg transition-opacity cursor-pointer ${
                      active
                        ? 'bg-black/45 opacity-100'
                        : 'bg-black/45 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                    }`}
                  >
                    <span className="h-9 w-9 rounded-full bg-[#E5953A] text-[#111215] flex items-center justify-center shadow-lg">
                      {active && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </span>
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onPlaySong(song, songs)}
                    className={`block max-w-full text-left text-sm font-semibold truncate cursor-pointer ${
                      active ? 'text-[#F2AD58]' : 'text-[#F4F4F6] hover:text-[#F2AD58]'
                    }`}
                  >
                    {song.title}
                  </button>
                  <p className="text-xs text-[#9BA1AE] truncate mt-0.5">{song.artist}</p>
                  <p className="text-[11px] text-[#7D8391] mt-1 font-mono tabular-nums truncate">
                    <span>{song.genre}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatDuration(song.duration)}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Your Playlists Shelf */}
      <section aria-labelledby="home-playlists-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 id="home-playlists-heading" className="font-display text-xl font-semibold text-[#F4F4F6]">
              Your Playlists
            </h2>
            <p className="text-xs text-[#9BA1AE] mt-0.5">
              Personal collections you have created
            </p>
          </div>
          {featuredPlaylists.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('playlists')}
              className="text-xs font-medium text-[#F2AD58] hover:underline cursor-pointer whitespace-nowrap"
            >
              Manage playlists
            </button>
          )}
        </div>

        {featuredPlaylists.length === 0 ? (
          <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-base font-semibold text-[#F4F4F6]">
                No playlists yet
              </p>
              <p className="text-xs text-[#9BA1AE] max-w-md">
                Create your own playlists to save favorite songs from the iTunes catalog and your
                uploads.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreatePlaylist}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Create Playlist</span>
            </button>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${
              featuredPlaylists.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
            }`}
          >
            {featuredPlaylists.map((playlist) => (
              <button
                key={playlist.id}
                type="button"
                onClick={() => onOpenPlaylist(playlist.id)}
                className="group text-left bg-[#14161C] border border-white/[0.07] hover:border-white/15 rounded-2xl p-3.5 transition-colors cursor-pointer space-y-3"
              >
                <ArtworkCover
                  src={playlist.coverUrl}
                  title={playlist.name}
                  size="lg"
                  className="aspect-square w-full rounded-xl border border-white/[0.06]"
                />
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold text-[#F4F4F6] group-hover:text-[#F2AD58] truncate transition-colors">
                    {playlist.name}
                  </p>
                  <p className="text-xs text-[#9BA1AE] line-clamp-2 leading-relaxed">
                    {playlist.description || 'Personal track rotation'}
                  </p>
                  <p className="text-[11px] text-[#7D8391] font-mono tabular-nums pt-0.5">
                    {playlist.songIds.length}{' '}
                    {playlist.songIds.length === 1 ? 'track' : 'tracks'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
