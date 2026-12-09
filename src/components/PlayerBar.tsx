import {
  Maximize2,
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

interface PlayerBarProps {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoplay: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleAutoplay: () => void;
  onExpand: () => void;
}

export function PlayerBar({
  currentSong,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  autoplay,
  onTogglePlay,
  onSeek,
  onNext,
  onPrev,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleAutoplay,
  onExpand,
}: PlayerBarProps) {
  const safeDuration = duration > 0 ? duration : currentSong?.duration ?? 0;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;

  if (!currentSong) {
    return null;
  }

  return (
    <footer
      aria-label="Music player"
      data-testid="persistent-player"
      className="fixed bottom-[52px] md:bottom-0 left-0 right-0 z-40 bg-[#12141A]/95 backdrop-blur-md border-t border-white/[0.08]"
    >
      {/* Mobile ultra-thin progress hairline */}
      <div className="md:hidden h-0.5 w-full bg-white/10">
        <div
          className="h-full bg-[#E5953A] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Mobile Compact Bar (52px height to stay well within 15% mobile sticky cap) */}
      <div className="md:hidden h-[52px] px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExpand}
          aria-label={`Expand full-screen player for ${currentSong.title}`}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <ArtworkCover
            src={currentSong.coverUrl}
            title={currentSong.title}
            accentTone={currentSong.accentTone}
            size="sm"
            className="h-9 w-9 rounded-md shrink-0 border border-white/10"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#F4F4F6] truncate">{currentSong.title}</p>
            <p className="text-[11px] text-[#9BA1AE] truncate">{currentSong.artist}</p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="h-10 w-10 flex items-center justify-center rounded-lg text-[#C8CDD8] hover:text-white cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="h-9 w-9 flex items-center justify-center rounded-full bg-[#E5953A] text-[#111215] cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="h-10 w-10 flex items-center justify-center rounded-lg text-[#C8CDD8] hover:text-white cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Desktop Studio Footer Player */}
      <div className="hidden md:grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-6 px-6 h-[82px]">
        {/* Left: Track info */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onExpand}
            aria-label={`Expand artwork for ${currentSong.title}`}
            className="relative group shrink-0 rounded-lg overflow-hidden border border-white/10 cursor-pointer"
          >
            <ArtworkCover
              src={currentSong.coverUrl}
              title={currentSong.title}
              accentTone={currentSong.accentTone}
              size="sm"
              className="h-12 w-12"
            />
          </button>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onExpand}
              className="block max-w-full text-left text-sm font-semibold text-[#F4F4F6] hover:text-[#F2AD58] truncate cursor-pointer transition-colors"
            >
              {currentSong.title}
            </button>
            <p className="text-xs text-[#9BA1AE] truncate">
              <span>{currentSong.artist}</span>
              <span aria-hidden="true"> · </span>
              <span>{currentSong.genre}</span>
            </p>
          </div>
        </div>

        {/* Center: Transport + Scrubber */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                shuffle ? 'text-[#F2AD58] bg-[#E5953A]/15' : 'text-[#9BA1AE] hover:text-[#F4F4F6]'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#C8CDD8] hover:text-[#F4F4F6] transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="h-10 w-10 rounded-full bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#C8CDD8] hover:text-[#F4F4F6] transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              aria-pressed={repeatMode !== 'off'}
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                repeatMode !== 'off'
                  ? 'text-[#F2AD58] bg-[#E5953A]/15'
                  : 'text-[#9BA1AE] hover:text-[#F4F4F6]'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="w-full max-w-lg flex items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-[#9BA1AE] w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              aria-label="Seek track position"
              min={0}
              max={safeDuration || 1}
              step={0.1}
              value={Math.min(currentTime, safeDuration || 1)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="studio-slider flex-1"
              style={{
                background: `linear-gradient(to right, #E5953A ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <span className="font-mono text-[11px] tabular-nums text-[#9BA1AE] w-9">
              {formatDuration(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right: Autoplay toggle + Volume + Expand */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onToggleAutoplay}
            aria-pressed={autoplay}
            className={`hidden lg:inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              autoplay
                ? 'bg-[#E5953A]/15 text-[#F2AD58] border border-[#E5953A]/35'
                : 'bg-white/5 text-[#9BA1AE] border border-white/10 hover:text-[#F4F4F6]'
            }`}
          >
            Autoplay {autoplay ? 'On' : 'Off'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-[#F4F4F6] transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="studio-slider w-24"
              style={{
                background: `linear-gradient(to right, #E5953A ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.14) ${(isMuted ? 0 : volume) * 100}%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
          </div>

          <button
            type="button"
            onClick={onExpand}
            aria-label="Expand full-screen player"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#C8CDD8] hover:text-[#F4F4F6] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
