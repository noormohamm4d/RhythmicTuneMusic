import { useEffect, useState } from 'react';
import {
  Disc3,
  Home,
  Library,
  ListMusic,
  Plus,
  Search,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { useMusicStore } from './hooks/useMusicStore';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import type { Playlist, ViewKey } from './types/music';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { PlaylistsView } from './components/PlaylistsView';
import { SearchView } from './components/SearchView';
import { UploadView } from './components/UploadView';
import { PlayerBar } from './components/PlayerBar';
import { FullScreenPlayer } from './components/FullScreenPlayer';
import { PlaylistModal } from './components/PlaylistModal';
import { AuthModal } from './components/AuthModal';
import { HeaderSearchBar } from './components/HeaderSearchBar';

const NAV_ITEMS: { key: ViewKey; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'library', label: 'Library', icon: Library },
  { key: 'playlists', label: 'Playlists', icon: ListMusic },
  { key: 'search', label: 'Search', icon: Search },
  { key: 'upload', label: 'Upload', icon: Upload },
];

export default function App() {
  const store = useMusicStore();
  const player = useAudioPlayer(store.allSongs);

  const [activeView, setActiveView] = useState<ViewKey>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Global Spacebar shortcut for play/pause when not typing in form fields
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      player.togglePlay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [player.togglePlay]);

  const handleNavigate = (view: ViewKey) => {
    setActiveView(view);
    if (view !== 'playlists') {
      setSelectedPlaylistId(null);
    }
  };

  const handleOpenPlaylist = (playlistId: string) => {
    setSelectedPlaylistId(playlistId);
    setActiveView('playlists');
  };

  const handleOpenCreatePlaylist = () => {
    setEditingPlaylist(null);
    setPlaylistModalOpen(true);
  };

  const handleOpenEditPlaylist = (playlist: Playlist) => {
    setEditingPlaylist(playlist);
    setPlaylistModalOpen(true);
  };

  const handleSavePlaylist = async (data: {
    name: string;
    description: string;
    coverUrl: string;
  }) => {
    if (editingPlaylist) {
      await store.updatePlaylist(editingPlaylist.id, data);
    } else {
      const createdId = await store.createPlaylist(data);
      setSelectedPlaylistId(createdId);
      setActiveView('playlists');
    }
  };

  const pageTitleMap: Record<ViewKey, string> = {
    home: 'Discover',
    library: 'Library',
    playlists: 'Playlists',
    search: 'Search',
    upload: 'Upload',
  };

  return (
    <div className="min-h-screen bg-[#0D0E11] text-[#F4F4F6] flex">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex flex-col w-[244px] shrink-0 bg-[#111318] border-r border-white/[0.08] fixed top-0 left-0 bottom-[82px] z-30">
        <div className="px-6 h-16 flex items-center border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <Disc3 className="w-5 h-5 text-[#E5953A] shrink-0" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight text-[#F4F4F6]">
              RhythmicTunes
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeView === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleNavigate(key)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1F27] text-[#F4F4F6]'
                    : 'text-[#9BA1AE] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#F2AD58]' : ''}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-2 px-3 pt-4 border-t border-white/[0.06] flex-1 overflow-y-auto">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-medium text-[#7D8391]">Playlists</span>
            <button
              type="button"
              onClick={handleOpenCreatePlaylist}
              aria-label="Create new playlist"
              className="h-7 w-7 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-[#F4F4F6] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-0.5">
            {store.allPlaylists.length === 0 ? (
              <button
                type="button"
                onClick={handleOpenCreatePlaylist}
                className="w-full px-3 py-2.5 rounded-lg text-left text-xs text-[#7D8391] hover:text-[#F4F4F6] hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                Create your first playlist
              </button>
            ) : (
              store.allPlaylists.slice(0, 8).map((pl) => {
                const selected = activeView === 'playlists' && selectedPlaylistId === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleOpenPlaylist(pl.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E5953A]/15 text-[#F2AD58] font-medium'
                        : 'text-[#9BA1AE] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="truncate">{pl.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#6D7382] shrink-0">
                      {pl.songIds.length}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 md:pl-[244px] flex flex-col min-h-screen">
        {/* Top Bar (3-zone clean header, non-sticky on mobile to respect 15% sticky budget) */}
        <header className="h-16 px-4 sm:px-8 border-b border-white/[0.08] bg-[#0D0E11]/95 md:sticky md:top-0 z-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="md:hidden flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Disc3 className="w-5 h-5 text-[#E5953A]" aria-hidden="true" />
              <span className="font-display text-base font-bold tracking-tight text-[#F4F4F6]">
                RhythmicTunes
              </span>
            </button>
            <span className="hidden md:inline text-sm font-medium text-[#9BA1AE] whitespace-nowrap">
              {pageTitleMap[activeView]}
            </span>
          </div>

          {activeView !== 'search' ? (
            <div className="hidden sm:flex items-center flex-1 max-w-md min-w-0">
              <HeaderSearchBar
                songs={store.allSongs}
                playlists={store.allPlaylists}
                onPlayRadio={(song) => player.playWithRadio(song, store.registerSongs)}
                onOpenPlaylist={handleOpenPlaylist}
                onRegisterSongs={store.registerSongs}
                onSubmitFullSearch={(q) => {
                  setSearchQuery(q);
                  setActiveView('search');
                }}
              />
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#16181F] hover:bg-[#1E212B] border border-white/10 text-xs font-medium text-[#F4F4F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {store.user?.photoURL ? (
                <img
                  src={store.user.photoURL}
                  alt={store.user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-3.5 h-3.5 text-[#F2AD58]" aria-hidden="true" />
              )}
              <span className="max-w-[120px] truncate">
                {store.user ? store.user.displayName || 'Account' : 'Sign in'}
              </span>
            </button>
          </div>
        </header>

        {/* Live Feedback Banner */}
        {store.statusNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mx-4 sm:mx-8 mt-4 px-4 py-2.5 rounded-xl bg-[#1A1D25] border border-[#E5953A]/35 text-xs text-[#F4F4F6] flex items-center justify-between"
          >
            <span>{store.statusNotice}</span>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 pb-36 md:pb-28">
          {activeView === 'home' && (
            <HomeView
              heroBannerUrl={store.heroBannerUrl}
              songs={store.allSongs}
              playlists={store.allPlaylists}
              currentSong={player.currentSong}
              isPlaying={player.isPlaying}
              onPlaySong={player.playSong}
              onOpenPlaylist={handleOpenPlaylist}
              onCreatePlaylist={handleOpenCreatePlaylist}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'library' && (
            <LibraryView
              songs={store.allSongs}
              userPlaylists={store.userPlaylists}
              currentSong={player.currentSong}
              isPlaying={player.isPlaying}
              genreLoading={store.genreLoading}
              onLoadGenre={store.loadGenreFromItunes}
              onPlaySong={player.playSong}
              onToggleInPlaylist={store.toggleSongInPlaylist}
              onDeleteSong={store.deleteSong}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'playlists' && (
            <PlaylistsView
              playlists={store.allPlaylists}
              userPlaylists={store.userPlaylists}
              allSongs={store.allKnownSongs}
              selectedPlaylistId={selectedPlaylistId}
              currentSong={player.currentSong}
              isPlaying={player.isPlaying}
              onSelectPlaylist={setSelectedPlaylistId}
              onOpenCreateModal={handleOpenCreatePlaylist}
              onOpenEditModal={handleOpenEditPlaylist}
              onDeletePlaylist={store.deletePlaylist}
              onToggleSongInPlaylist={store.toggleSongInPlaylist}
              onPlayPlaylist={player.playPlaylist}
            />
          )}

          {activeView === 'search' && (
            <SearchView
              query={searchQuery}
              onQueryChange={setSearchQuery}
              songs={store.allSongs}
              playlists={store.allPlaylists}
              userPlaylists={store.userPlaylists}
              currentSong={player.currentSong}
              isPlaying={player.isPlaying}
              onPlayRadio={(song) => player.playWithRadio(song, store.registerSongs)}
              onOpenPlaylist={handleOpenPlaylist}
              onToggleInPlaylist={store.toggleSongInPlaylist}
              onDeleteSong={store.deleteSong}
              onRegisterSongs={store.registerSongs}
            />
          )}

          {activeView === 'upload' && (
            <UploadView
              isSignedIn={Boolean(store.user)}
              onUploadSong={store.createSong}
              onUploadSuccess={(song) => {
                player.playSong(song, [song, ...store.allSongs]);
                setActiveView('library');
              }}
            />
          )}
        </main>
      </div>

      {/* Persistent Compact Player Footer */}
      <PlayerBar
        currentSong={player.currentSong}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        shuffle={player.shuffle}
        repeatMode={player.repeatMode}
        autoplay={player.autoplay}
        onTogglePlay={player.togglePlay}
        onSeek={player.seek}
        onNext={player.nextTrack}
        onPrev={player.prevTrack}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeatMode}
        onToggleAutoplay={player.toggleAutoplay}
        onExpand={() => player.setIsExpanded(true)}
      />

      {/* Mobile Compact Bottom Tab Bar (52px height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[52px] bg-[#0F1116]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = activeView === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleNavigate(key)}
              aria-current={active ? 'page' : undefined}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-[#F2AD58]' : 'text-[#9BA1AE]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Expandable Full-Screen Player */}
      <FullScreenPlayer
        isOpen={player.isExpanded}
        currentSong={player.currentSong}
        queue={player.queue}
        currentIndex={player.currentIndex}
        queueSourceLabel={player.queueSourceLabel}
        radioLoading={player.radioLoading}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        shuffle={player.shuffle}
        repeatMode={player.repeatMode}
        autoplay={player.autoplay}
        audioError={player.audioError}
        onClose={() => player.setIsExpanded(false)}
        onTogglePlay={player.togglePlay}
        onSeek={player.seek}
        onNext={player.nextTrack}
        onPrev={player.prevTrack}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeatMode}
        onToggleAutoplay={player.toggleAutoplay}
        onSelectQueueIndex={player.selectQueueIndex}
      />

      {/* Playlist Create/Edit Modal */}
      <PlaylistModal
        isOpen={playlistModalOpen}
        editingPlaylist={editingPlaylist}
        onClose={() => setPlaylistModalOpen(false)}
        onSubmit={handleSavePlaylist}
      />

      {/* Account / Google Sign-In Modal */}
      <AuthModal
        isOpen={authModalOpen}
        user={store.user}
        busy={store.authBusy}
        error={store.authError}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={store.signInWithGoogle}
        onSignOut={store.signOutUser}
      />
    </div>
  );
}
