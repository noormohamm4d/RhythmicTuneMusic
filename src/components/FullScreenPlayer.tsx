import { useEffect } from 'react';
import {
  ChevronDown,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RepeatMode, Song } from '../types/music';
import { formatDuration } from '../utils/musicLogic';
import { ArtworkCover } from './ArtworkCover';

interface FullScreenPlayerProps {
  isOpen: boolean;
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  queueSourceLabel: string;
  radioLoading: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoplay: boolean;
  audioError: string | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleAutoplay: () => void;
  onSelectQueueIndex: (index: number) => void;
}

export function FullScreenPlayer({
  isOpen,
  currentSong,
  queue,
  currentIndex,
  queueSourceLabel,
  radioLoading,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  autoplay,
  audioError,
  onClose,
  onTogglePlay,
  onSeek,
  onNext,
  onPrev,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleAutoplay,
  onSelectQueueIndex,
}: FullScreenPlayerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !currentSong) {
    return null;
  }

  const safeDuration = duration > 0 ? duration : currentSong.duration;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen music player"
      className="fixed inset-0 z-50 bg-[#0B0C0F] text-[#F4F4F6] flex flex-col overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Collapse full-screen player"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[#C8CDD8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
          <span>Minimize</span>
        </button>

        <span className="text-xs font-medium text-[#9BA1AE]">Now Playing</span>

        <button
          type="button"
          onClick={onToggleAutoplay}
          aria-pressed={autoplay}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            autoplay
              ? 'bg-[#E5953A]/20 text-[#F2AD58] border border-[#E5953A]/40'
              : 'bg-white/5 text-[#9BA1AE] border border-white/10 hover:text-white'
          }`}
        >
          Autoplay: {autoplay ? 'On' : 'Off'}
        </button>
      </div>

      {/* Main Split Stage */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-10 items-center">
        {/* Left: Artwork + Primary Transport */}
        <div className="flex flex-col items-center lg:items-start gap-6">
          <ArtworkCover
            src={currentSong.coverUrl}
            title={currentSong.title}
            accentTone={currentSong.accentTone}
            size="xl"
            className="w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-2xl border border-white/10 shadow-2xl"
          />

          <div className="w-full max-w-md text-center lg:text-left space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F6]">
              {currentSong.title}
            </h2>
            <p className="text-sm text-[#9BA1AE]">
              <span className="text-[#D4D8E2] font-medium">{currentSong.artist}</span>
              <span aria-hidden="true"> · </span>
              <span>{currentSong.album}</span>
              <span aria-hidden="true"> · </span>
              <span>{currentSong.genre}</span>
            </p>
            {audioError && (
              <p className="text-xs text-red-400 pt-1">{audioError}</p>
            )}
          </div>

          {/* Interactive Scrubber */}
          <div className="w-full max-w-md space-y-2">
            <input
              type="range"
              aria-label="Full-screen seek slider"
              min={0}
              max={safeDuration || 1}
              step={0.1}
              value={Math.min(currentTime, safeDuration || 1)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="studio-slider w-full"
              style={{
                background: `linear-gradient(to right, #E5953A ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#9BA1AE]">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(safeDuration)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="w-full max-w-md flex items-center justify-between">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`h-11 w-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                shuffle ? 'text-[#F2AD58] bg-[#E5953A]/15' : 'text-[#9BA1AE] hover:text-white'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="h-11 w-11 rounded-xl flex items-center justify-center text-[#E4E7EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="h-14 w-14 rounded-full bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="h-11 w-11 rounded-xl flex items-center justify-center text-[#E4E7EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              aria-pressed={repeatMode !== 'off'}
              className={`h-11 w-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                repeatMode !== 'off'
                  ? 'text-[#F2AD58] bg-[#E5953A]/15'
                  : 'text-[#9BA1AE] hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Volume */}
          <div className="w-full max-w-md flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              className="h-10 w-10 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-white cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Full-screen volume"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="studio-slider flex-1"
              style={{
                background: `linear-gradient(to right, #E5953A ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.16) ${(isMuted ? 0 : volume) * 100}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <span className="font-mono text-xs tabular-nums text-[#9BA1AE] w-10 text-right">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>

        {/* Right: Up Next Queue */}
        <div className="bg-[#14161C] border border-white/[0.08] rounded-2xl p-5 flex flex-col max-h-[520px]">
          <div className="flex items-start justify-between gap-3 pb-3 mb-3 border-b border-white/[0.08]">
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-[#F4F4F6]">Up Next Queue</h3>
              <p className="text-xs text-[#9BA1AE] truncate mt-0.5">{queueSourceLabel}</p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#9BA1AE] shrink-0 inline-flex items-center gap-1.5">
              {radioLoading && (
                <Loader2 className="w-3 h-3 animate-spin text-[#E5953A]" aria-hidden="true" />
              )}
              <span>
                {queue.length} {queue.length === 1 ? 'track' : 'tracks'}
              </span>
            </span>
          </div>

          <div className="overflow-y-auto space-y-1 pr-1">
            {queue.map((song, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={`${song.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectQueueIndex(idx)}
                  className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#E5953A]/15' : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <ArtworkCover
                    src={song.coverUrl}
                    title={song.title}
                    accentTone={song.accentTone}
                    size="sm"
                    className="h-10 w-10 rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        active ? 'text-[#F2AD58]' : 'text-[#F4F4F6]'
                      }`}
                    >
                      {song.title}
                    </p>
                    <p className="text-xs text-[#9BA1AE] truncate">
                      <span>{song.artist}</span>
                      {song.radioReason && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#7D8391]">{song.radioReason}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#9BA1AE]">
                    {formatDuration(song.duration)}
                  </span>
                </button>
              );
            })}
            {radioLoading && (
              <div className="px-2 py-3 text-xs text-[#9BA1AE] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5953A]" aria-hidden="true" />
                <span>Building balanced mix from album, artist & vibe...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
