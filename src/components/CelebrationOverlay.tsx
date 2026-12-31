import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { RotateCcw, X } from 'lucide-react';
import type { CelebrationPhase } from '@/src/types/experience';

interface CelebrationOverlayProps {
  celebrationPhase: CelebrationPhase;
  countdownValue: number | null; // 11 = "GET READY", 10..1 = digits
  showFinaleBanner: boolean;
  onDismissBanner: () => void;
  onReplayCountdown: () => void;
}

/**
 * Dramatic cinematic typography overlay for:
 * - Countdown sequence: "GET READY" -> 10 ... 1 with GSAP scale/fade pulse
 * - Grand Finale moment: giant glowing "HAPPY NEW YEAR 2027" display
 * Zero gift boxes or personal messages (reserved strictly for Stage 6).
 */
export function CelebrationOverlay({
  celebrationPhase,
  countdownValue,
  showFinaleBanner,
  onDismissBanner,
  onReplayCountdown,
}: CelebrationOverlayProps) {
  const digitRef = useRef<HTMLDivElement | null>(null);
  const finaleRef = useRef<HTMLDivElement | null>(null);

  // Smooth GSAP scale-and-fade punch on every countdown tick
  useEffect(() => {
    if (celebrationPhase !== 'countdown' || countdownValue === null || !digitRef.current) return;
    gsap.killTweensOf(digitRef.current);
    gsap.fromTo(
      digitRef.current,
      { scale: 0.72, opacity: 0, y: 14 },
      {
        scale: 1,
        opacity: 1,
        y: 0,
        duration: 0.36,
        ease: 'back.out(1.7)',
      },
    );
    gsap.to(digitRef.current, {
      opacity: 0,
      scale: 1.12,
      duration: 0.28,
      delay: 0.66,
      ease: 'power2.in',
    });
  }, [celebrationPhase, countdownValue]);

  // Sweeping luminous arrival for "HAPPY NEW YEAR 2027"
  useEffect(() => {
    if (celebrationPhase !== 'finale' || !showFinaleBanner || !finaleRef.current) return;
    gsap.killTweensOf(finaleRef.current);
    gsap.fromTo(
      finaleRef.current,
      { scale: 0.84, opacity: 0, y: 20 },
      {
        scale: 1,
        opacity: 1,
        y: 0,
        duration: 1.1,
        ease: 'power3.out',
      },
    );
  }, [celebrationPhase, showFinaleBanner]);

  if (celebrationPhase === 'idle') return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-4 text-center"
      aria-live="polite"
    >
      {celebrationPhase === 'countdown' && countdownValue !== null && (
        <div
          ref={digitRef}
          className="flex flex-col items-center select-none will-change-transform"
        >
          {countdownValue === 11 ? (
            <span
              className="font-serif text-[clamp(2.4rem,8vw,5.4rem)] font-light tracking-[0.26em] text-[#fff3d2] uppercase"
              style={{
                textShadow:
                  '0 0 38px rgba(241, 209, 138, 0.72), 0 0 80px rgba(138, 102, 255, 0.55)',
              }}
            >
              Get Ready
            </span>
          ) : (
            <span
              className="font-serif text-[clamp(6.8rem,24vw,14rem)] font-light leading-none tabular-nums text-[#fff8e6]"
              style={{
                textShadow:
                  countdownValue <= 3
                    ? '0 0 50px rgba(255, 198, 102, 0.92), 0 0 110px rgba(255, 118, 182, 0.65)'
                    : '0 0 42px rgba(241, 209, 138, 0.78), 0 0 92px rgba(138, 102, 255, 0.58)',
              }}
            >
              {countdownValue}
            </span>
          )}
        </div>
      )}

      {celebrationPhase === 'finale' && showFinaleBanner && (
        <div
          ref={finaleRef}
          className="flex max-w-4xl flex-col items-center gap-4 -translate-y-12 select-none will-change-transform sm:-translate-y-16"
        >
          <p className="text-[11px] font-medium tracking-[0.42em] text-[#f5dda1] uppercase opacity-95 sm:text-xs">
            Welcome to Midnight
          </p>
          <h2
            className="bg-gradient-to-b from-[#fffdf4] via-[#fce29a] to-[#e0a64c] bg-clip-text font-serif text-[clamp(2.6rem,8.4vw,6.2rem)] font-normal leading-[1.02] tracking-[0.09em] text-transparent uppercase"
            style={{
              filter:
                'drop-shadow(0 0 32px rgba(245, 204, 110, 0.55)) drop-shadow(0 0 70px rgba(154, 112, 255, 0.45))',
            }}
          >
            Happy New Year 2027
          </h2>

          <div className="pointer-events-auto mt-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReplayCountdown}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#f1d18a]/45 bg-[rgba(12,11,34,0.72)] px-4 text-[11px] font-medium tracking-[0.12em] text-[#fff1c9] uppercase transition-colors hover:border-[#f1d18a]/75 hover:bg-[rgba(28,22,64,0.85)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Replay Countdown</span>
            </button>
            <button
              type="button"
              onClick={onDismissBanner}
              aria-label="Hide banner to view fireworks"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/18 bg-[rgba(10,11,30,0.68)] px-3.5 text-[11px] font-medium tracking-[0.1em] text-[#d5cfe4] uppercase transition-colors hover:border-white/38 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>View Sky</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
