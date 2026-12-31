import { type RefObject } from 'react';
import { FastForward } from 'lucide-react';
import { CINEMATIC_SCENES, EXPERIENCE_COPY } from '@/src/config/experienceConfig';

interface CinematicOverlayProps {
  activeSceneIndex: number;
  progressBarElRef: RefObject<HTMLDivElement | null>;
  onSkip: () => void;
}

/**
 * Minimal, unobtrusive overlay displayed only during the 5-scene drone reveal.
 * Renders quiet chapter text, a hairline progress track, and a clean Skip Intro button.
 */
export function CinematicOverlay({
  activeSceneIndex,
  progressBarElRef,
  onSkip,
}: CinematicOverlayProps) {
  const scene = CINEMATIC_SCENES[activeSceneIndex] ?? CINEMATIC_SCENES[0];
  const numberLabel = String(scene.index + 1).padStart(2, '0');

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between gap-4 px-5 sm:bottom-7 sm:px-8">
      {/* Quiet chapter indicator & hairline progress bar (unboxed, anti-slop) */}
      <div className="flex min-w-0 max-w-[65vw] flex-col gap-2">
        <div className="flex items-center gap-2.5 text-[12px] tracking-[0.14em] text-[#e5e0f0]">
          <span className="tabular-nums text-[#f1d18a]">{numberLabel}</span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span className="truncate font-medium">{scene.title}</span>
        </div>

        <div className="relative h-[1.5px] w-40 overflow-hidden rounded-full bg-white/15 sm:w-56">
          <div
            ref={progressBarElRef}
            className="h-full w-full origin-left rounded-full will-change-transform"
            style={{
              transform: 'scaleX(0)',
              background:
                'linear-gradient(90deg, rgba(145,116,255,0.85) 0%, #dfb45e 65%, #fae8be 100%)',
            }}
          />
        </div>
      </div>

      {/* Subtle Skip Intro button */}
      <button
        type="button"
        onClick={onSkip}
        className="pointer-events-auto inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-white/18 bg-[rgba(8,10,28,0.72)] px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#ebe6f2] shadow-[0_8px_24px_rgba(2,3,12,0.45)] transition-all duration-200 hover:border-[#dfb45e]/60 hover:bg-[rgba(20,18,48,0.88)] hover:text-[#f9e9bd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615]"
      >
        <span>{EXPERIENCE_COPY.skipLabel}</span>
        <FastForward className="h-3.5 w-3.5 text-[#f1d18a]" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
