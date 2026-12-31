import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { EXPERIENCE_COPY } from '@/src/config/experienceConfig';
import type { ExperiencePhase } from '@/src/types/experience';
import { EnterButton } from './EnterButton';
import { LoadingIndicator } from './LoadingIndicator';

interface OpeningScreenProps {
  phase: ExperiencePhase;
  isIntroReady: boolean;
  loadingProgress?: number;
  onEnter: () => void;
}

/**
 * Stage 1 cinematic opening composition with GSAP entrance choreography
 * and smooth forward-dissolve exit transition.
 */
export function OpeningScreen({
  phase,
  isIntroReady,
  loadingProgress,
  onEnter,
}: OpeningScreenProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const yearRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  // Choreographed cinematic entrance
  useLayoutEffect(() => {
    if (phase !== 'intro') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        gsap.set(
          [
            yearRef.current,
            headingRef.current,
            subtitleRef.current,
            loaderRef.current,
            ctaRef.current,
          ],
          { opacity: 1, y: 0, scale: 1 },
        );
        return;
      }

      gsap.set(
        [
          yearRef.current,
          headingRef.current,
          subtitleRef.current,
          loaderRef.current,
          ctaRef.current,
        ],
        { willChange: 'transform, opacity' },
      );

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        yearRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.9 },
        0.1,
      )
        .fromTo(
          headingRef.current,
          { opacity: 0, y: 20, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 1.15 },
          0.26,
        )
        .fromTo(
          subtitleRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.95 },
          0.52,
        )
        .fromTo(
          loaderRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.75 },
          0.7,
        )
        .fromTo(
          ctaRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.85 },
          0.84,
        );
    }, rootRef);

    return () => ctx.revert();
  }, [phase]);

  // Smooth exit sequence synchronized with the 3D CameraRig warp
  useLayoutEffect(() => {
    if (phase !== 'entering') return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      tl.to(
        [ctaRef.current, loaderRef.current],
        { opacity: 0, y: 14, duration: 0.45, stagger: 0.05 },
        0,
      )
        .to(
          [subtitleRef.current, headingRef.current, yearRef.current],
          { opacity: 0, y: -16, scale: 1.04, duration: 0.85, stagger: 0.06 },
          0.08,
        );
    }, rootRef);

    return () => ctx.revert();
  }, [phase]);

  const isEntering = phase === 'entering';

  return (
    <main
      ref={rootRef}
      className={`relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-6 py-12 text-center ${
        isEntering ? 'pointer-events-none' : ''
      }`}
    >
      <div className="flex max-w-4xl flex-col items-center">
        {/* Year lockup with refined hairline framing */}
        <div
          ref={yearRef}
          className="mb-6 flex items-center gap-4 sm:mb-7 sm:gap-5"
        >
          <span
            aria-hidden="true"
            className="h-px w-8 bg-gradient-to-r from-transparent to-[#dfb45e]/75 sm:w-12"
          />
          <span className="year-luminous font-display tabular-nums text-[1.125rem] font-medium tracking-[0.42em] text-[#f4dfb0] sm:text-[1.25rem]">
            {EXPERIENCE_COPY.year}
          </span>
          <span
            aria-hidden="true"
            className="h-px w-8 bg-gradient-to-l from-transparent to-[#dfb45e]/75 sm:w-12"
          />
        </div>

        {/* Main display heading */}
        <h1
          ref={headingRef}
          className="heading-luminous title-gold-gradient text-balance font-display text-[clamp(2.5rem,7.2vw,5.4rem)] font-medium leading-[1.06] tracking-[0.16em]"
        >
          {EXPERIENCE_COPY.heading}
        </h1>

        {/* Poetic subtitle */}
        <p
          ref={subtitleRef}
          className="mt-5 max-w-xl font-display text-[clamp(1.2rem,2.3vw,1.625rem)] font-normal italic leading-[1.45] tracking-[0.03em] text-[#dcd7e8] sm:mt-6"
        >
          {EXPERIENCE_COPY.subtitle}
        </p>

        {/* Animated loading indicator settling cleanly once calibrated */}
        <div ref={loaderRef} className="mt-10 sm:mt-12">
          <LoadingIndicator
            isComplete={isIntroReady}
            progress={loadingProgress}
            label={isIntroReady ? undefined : EXPERIENCE_COPY.loadingLabel}
          />
        </div>

        {/* Primary interactive entry CTA */}
        <div ref={ctaRef} className="mt-7 sm:mt-8">
          <EnterButton
            label={EXPERIENCE_COPY.enterLabel}
            onClick={onEnter}
            disabled={isEntering}
          />
        </div>
      </div>
    </main>
  );
}
