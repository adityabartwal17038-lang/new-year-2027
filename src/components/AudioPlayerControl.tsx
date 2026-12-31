import { useEffect, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { celebrationAudio, type AudioSnapshot } from '@/src/audio/celebrationAudio';

/**
 * Corner audio toggle preserved from Stage 1, now backed by the real Web Audio
 * celebratory music engine with an expandable compact player (Play/Pause,
 * Volume slider, Mute/Unmute, and honest track indicator). Never autoplays.
 */
export function AudioPlayerControl() {
  const [isOpen, setIsOpen] = useState(false);
  const [snap, setSnap] = useState<AudioSnapshot>(() => celebrationAudio.getSnapshot());

  useEffect(() => {
    return celebrationAudio.subscribe(setSnap);
  }, []);

  const isAudible = snap.isPlaying && !snap.isMuted;

  return (
    <div className="fixed right-5 top-5 z-30 flex flex-col items-end gap-2 sm:right-7 sm:top-7">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="Toggle music controls"
          title="Celebration music controls"
          className={`flex h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[11px] font-medium tracking-[0.1em] uppercase shadow-[0_6px_24px_rgba(3,4,14,0.45)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75 ${
            isAudible
              ? 'border-[#dfb45e]/50 bg-[rgba(22,19,52,0.82)] text-[#f9e9bd]'
              : 'border-white/15 bg-[rgba(10,11,30,0.72)] text-[#d7d2e6] hover:border-[#dfb45e]/50 hover:text-[#f9e9bd]'
          }`}
        >
          <Music className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">{isAudible ? 'Playing' : 'Music'}</span>
        </button>

        <button
          type="button"
          onClick={() => celebrationAudio.toggleMute()}
          aria-label={snap.isMuted || !snap.isPlaying ? 'Unmute celebration audio' : 'Mute celebration audio'}
          aria-pressed={isAudible}
          title={isAudible ? 'Mute audio' : 'Play & unmute celebration audio'}
          className="group flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[rgba(10,11,30,0.72)] text-[#e7e2d7] shadow-[0_6px_24px_rgba(3,4,14,0.45)] transition-all duration-200 hover:border-[#dfb45e]/55 hover:bg-[rgba(20,18,48,0.86)] hover:text-[#f9e9bd] hover:shadow-[0_0_24px_rgba(223,180,94,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615]"
        >
          {isAudible ? (
            <Volume2 className="h-[18px] w-[18px] text-[#f1d18a] transition-transform duration-200 group-hover:scale-105" strokeWidth={1.65} />
          ) : (
            <VolumeX className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-105" strokeWidth={1.65} />
          )}
        </button>
      </div>

      {isOpen && (
        <div
          role="region"
          aria-label="Background music player"
          className="w-64 rounded-2xl border border-white/14 bg-[rgba(9,10,28,0.86)] p-3.5 shadow-[0_14px_40px_rgba(2,3,12,0.68)]"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium tracking-[0.04em] text-[#f7eed4]">
                {snap.trackLabel}
              </p>
              <p className="text-[10px] tracking-[0.1em] text-[#a7a1be] uppercase">
                {snap.isPlaying ? (snap.isMuted ? 'Muted' : '118 BPM Live Synth') : 'Paused'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => celebrationAudio.togglePlay()}
              aria-label={snap.isPlaying ? 'Pause music' : 'Play music'}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#dfb45e]/45 bg-[#dfb45e]/16 text-[#f9e9bd] transition-colors hover:bg-[#dfb45e]/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75"
            >
              {snap.isPlaying ? (
                <Pause className="h-4 w-4" strokeWidth={1.85} />
              ) : (
                <Play className="ml-0.5 h-4 w-4" strokeWidth={1.85} />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => celebrationAudio.setMuted(!snap.isMuted)}
              aria-label={snap.isMuted ? 'Unmute volume' : 'Mute volume'}
              className="cursor-pointer text-[#c9c3d8] transition-colors hover:text-[#f9e9bd]"
            >
              {snap.isMuted || snap.volume === 0 ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.7} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.7} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={snap.isMuted ? 0 : snap.volume}
              onChange={(e) => celebrationAudio.setVolume(parseFloat(e.target.value))}
              aria-label="Music volume"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#f1d18a]"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-[#bdb6d0]">
              {Math.round((snap.isMuted ? 0 : snap.volume) * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
