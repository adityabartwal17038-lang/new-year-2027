import { Home, RotateCcw, Sparkles } from 'lucide-react';
import type { CelebrationPhase } from '@/src/types/experience';

interface WorldControlsDockProps {
  celebrationPhase: CelebrationPhase;
  isHouseOpen: boolean;
  onOpenHouse: () => void;
  onReplayCharacters: () => void;
  onStartCountdown: () => void;
}

/**
 * Minimal top-left world controls:
 * - Prominent New Year 2027 Countdown trigger
 * - Direct press button to open "Our House" from anywhere on the island
 * - Compact icon-only Reset Couple button beside them
 */
export function WorldControlsDock({
  celebrationPhase,
  isHouseOpen,
  onOpenHouse,
  onReplayCharacters,
  onStartCountdown,
}: WorldControlsDockProps) {
  return (
    <div className="pointer-events-none fixed left-4 top-4 z-30 flex flex-wrap items-center gap-2 sm:left-7 sm:top-7">
      <button
        type="button"
        onClick={onStartCountdown}
        disabled={celebrationPhase === 'countdown'}
        title="Start the New Year 2027 countdown & fireworks finale"
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[11px] font-semibold tracking-[0.12em] uppercase shadow-[0_8px_28px_rgba(3,4,14,0.52)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80 ${
          celebrationPhase === 'countdown'
            ? 'cursor-default border-[#f1d18a]/40 bg-[rgba(30,22,62,0.82)] text-[#ffe9b5]/85'
            : 'border-[#f1d18a]/60 bg-gradient-to-r from-[#3a2168]/88 via-[#4f2c82]/88 to-[#2c2564]/88 text-[#fff6dc] hover:-translate-y-0.5 hover:border-[#ffe59e] hover:shadow-[0_0_26px_rgba(241,209,138,0.4)]'
        }`}
      >
        <Sparkles className="h-3.5 w-3.5 text-[#ffe191]" strokeWidth={1.9} aria-hidden="true" />
        <span>{celebrationPhase === 'countdown' ? 'Counting...' : 'Countdown'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenHouse}
        title={isHouseOpen ? 'Exit Our House' : 'Open Our House'}
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[11px] font-semibold tracking-[0.12em] uppercase shadow-[0_8px_28px_rgba(3,4,14,0.52)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cf82]/80 ${
          isHouseOpen
            ? 'border-[#ffe19c] bg-gradient-to-r from-[#7c3b7a]/92 via-[#91427e]/92 to-[#3f2668]/92 text-[#fff8e6] shadow-[0_0_26px_rgba(245,207,130,0.42)]'
            : 'border-[#f5cf82]/50 bg-[rgba(28,18,52,0.84)] text-[#fff1cf] hover:-translate-y-0.5 hover:border-[#ffe39a] hover:bg-[rgba(56,30,78,0.9)]'
        }`}
      >
        <Home className="h-3.5 w-3.5 text-[#ffe19c]" strokeWidth={1.9} aria-hidden="true" />
        <span>{isHouseOpen ? 'Exit House' : 'Our House'}</span>
      </button>

      <button
        type="button"
        onClick={onReplayCharacters}
        aria-label="Bring couple back to central plaza"
        title="Bring couple back to the central plaza"
        className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/16 bg-[rgba(10,11,30,0.74)] text-[#dfd9ed] shadow-[0_8px_24px_rgba(3,4,14,0.45)] transition-colors duration-200 hover:border-[#dfb45e]/55 hover:bg-[rgba(22,19,52,0.86)] hover:text-[#ffe6a3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
