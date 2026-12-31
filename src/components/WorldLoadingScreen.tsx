import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft } from 'lucide-react';
import { EXPERIENCE_COPY } from '@/src/config/experienceConfig';
import { LoadingIndicator } from './LoadingIndicator';

interface WorldLoadingScreenProps {
  onReturn: () => void;
}

/**
 * Stage 1 destination placeholder confirming the transition into the 3D world.
 * Designed as the clean hand-off screen while Stage 2 (floating island & world) is built.
 */
export function WorldLoadingScreen({ onReturn }: WorldLoadingScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageIndex, setStageIndex] = useState(0);

  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        gsap.set(containerRef.current, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: 18, scale: 0.985 },
        { opacity: 1, y: 0, scale: 1, duration: 0.95, ease: 'power3.out' },
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // Calmly cycle preparation messages while on the loading screen
  useEffect(() => {
    const interval = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % EXPERIENCE_COPY.worldLoadingStages.length);
    }, 2600);
    return () => window.clearInterval(interval);
  }, []);

  const currentStage = EXPERIENCE_COPY.worldLoadingStages[stageIndex];

  return (
    <main className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-6 py-12 text-center">
      <div
        ref={containerRef}
        className="flex max-w-lg flex-col items-center rounded-2xl border border-white/10 bg-[rgba(9,10,28,0.62)] px-7 py-10 shadow-[0_24px_80px_rgba(2,3,12,0.6)] sm:px-12 sm:py-12"
      >
        {/* Minimal rotating celestial horizon crest (inline SVG, zero external assets) */}
        <div className="relative mb-8 flex h-20 w-20 items-center justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 80 80"
            className="ring-orbit-slow h-20 w-20 text-[#dfb45e]/55"
            fill="none"
          >
            <circle cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 5" />
            <circle cx="40" cy="40" r="28" stroke="rgba(191,177,255,0.35)" strokeWidth="0.6" />
            <circle cx="40" cy="4" r="2" fill="#f9e9bd" />
          </svg>
          <span className="absolute font-display tabular-nums text-[0.9rem] tracking-[0.26em] text-[#f4dfb0]">
            {EXPERIENCE_COPY.year}
          </span>
        </div>

        <h2 className="title-gold-gradient text-balance font-display text-[clamp(1.85rem,4vw,2.6rem)] font-medium leading-[1.15] tracking-[0.06em]">
          {EXPERIENCE_COPY.worldLoadingHeading}
        </h2>

        <p className="mt-4 max-w-md text-[15px] leading-[1.65] text-[#cdc8dc]">
          {EXPERIENCE_COPY.worldLoadingBody}
        </p>

        <div className="mt-8">
          <LoadingIndicator label={currentStage} />
        </div>

        <button
          type="button"
          onClick={onReturn}
          className="mt-9 inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-transparent px-5 text-[12px] font-medium tracking-[0.12em] text-[#dcd7e8] transition-all duration-200 hover:border-[#dfb45e]/55 hover:bg-white/5 hover:text-[#f9e9bd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{EXPERIENCE_COPY.returnLabel}</span>
        </button>
      </div>
    </main>
  );
}
