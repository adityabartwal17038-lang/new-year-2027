import { useMemo, type CSSProperties } from 'react';
import { createSeededRandom } from '@/src/utils/webgl';

interface StarSpec {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  color: string;
}

interface MoteSpec {
  id: number;
  left: string;
  bottom: string;
  size: number;
  duration: string;
  delay: string;
  driftX: string;
  color: string;
}

interface AtmosphericBackdropProps {
  /** True when WebGL canvas failed or is unavailable; enhances CSS star density as fallback. */
  isFallback?: boolean;
  /** True once inside the interactive 3D island scene so CSS motes fade gracefully. */
  isInWorld?: boolean;
}

/**
 * Provides instant cinematic midnight gradients, soft CSS-animated nebula
 * glow layers, subtle ambient particles, and an edge vignette scrim.
 * Acts both as the initial zero-latency frame and as a graceful fallback if WebGL is disabled.
 */
export function AtmosphericBackdrop({
  isFallback = false,
  isInWorld = false,
}: AtmosphericBackdropProps) {
  const stars = useMemo<StarSpec[]>(() => {
    const rng = createSeededRandom(202788);
    const count = isFallback ? 85 : 28;
    const palette = ['#ffffff', '#dce7ff', '#d5c7ff', '#fae7b8'];

    return Array.from({ length: count }, (_, id) => ({
      id,
      left: `${(rng() * 100).toFixed(2)}%`,
      top: `${(rng() * 88).toFixed(2)}%`,
      size: rng() > 0.85 ? 2.4 : 1.1 + rng() * 1.1,
      duration: `${(3.2 + rng() * 4.5).toFixed(2)}s`,
      delay: `${(-rng() * 6).toFixed(2)}s`,
      color: palette[Math.floor(rng() * palette.length)],
    }));
  }, [isFallback]);

  const motes = useMemo<MoteSpec[]>(() => {
    const rng = createSeededRandom(772027);
    const count = isFallback ? 18 : 10;
    const colors = ['rgba(249, 233, 189, 0.72)', 'rgba(191, 177, 255, 0.55)'];

    return Array.from({ length: count }, (_, id) => ({
      id,
      left: `${(8 + rng() * 84).toFixed(2)}%`,
      bottom: `${(4 + rng() * 48).toFixed(2)}%`,
      size: 2 + rng() * 2.5,
      duration: `${(10 + rng() * 9).toFixed(2)}s`,
      delay: `${(-rng() * 14).toFixed(2)}s`,
      driftX: `${((rng() - 0.5) * 44).toFixed(1)}px`,
      color: colors[rng() > 0.35 ? 0 : 1],
    }));
  }, [isFallback]);

  return (
    <>
      {/* Base midnight canvas & aurora layers beneath WebGL */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 100% 70% at 50% 108%, #2a1850 0%, #110f32 42%, #050615 86%)',
        }}
      >
        <div
          className="aurora-layer-a absolute -left-[15%] top-[8%] h-[62vh] w-[70vw] rounded-full"
          style={{
            background:
              'radial-gradient(circle at center, rgba(124, 92, 255, 0.22) 0%, rgba(76, 111, 255, 0.08) 42%, transparent 72%)',
          }}
        />
        <div
          className="aurora-layer-b absolute -right-[12%] bottom-[6%] h-[58vh] w-[66vw] rounded-full"
          style={{
            background:
              'radial-gradient(circle at center, rgba(96, 52, 168, 0.24) 0%, rgba(223, 180, 94, 0.07) 48%, transparent 74%)',
          }}
        />
        <div
          className="horizon-glow-breath absolute bottom-[-16vh] left-1/2 h-[38vh] w-[76vw] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(223, 180, 94, 0.20) 0%, rgba(124, 92, 255, 0.10) 45%, transparent 75%)',
          }}
        />

        {/* Twinkling CSS stars (fallback + initial frame) */}
        {stars.map((star) => (
          <span
            key={star.id}
            className="css-star-twinkle absolute rounded-full"
            style={
              {
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.color,
                boxShadow: `0 0 ${star.size * 3}px ${star.color}`,
                '--twinkle-duration': star.duration,
                '--twinkle-delay': star.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle atmospheric overlay above the 3D canvas for legibility & depth */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[2] overflow-hidden transition-opacity duration-1000 ${
          isInWorld && !isFallback ? 'opacity-20' : 'opacity-100'
        }`}
      >
        <div className="midnight-vignette absolute inset-0" />

        {/* Soft bottom-horizon golden atmospheric mist */}
        <div
          className="horizon-glow-breath absolute bottom-[-18vh] left-1/2 h-[34vh] w-[68vw] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(223, 180, 94, 0.12) 0%, rgba(124, 92, 255, 0.06) 44%, transparent 74%)',
          }}
        />

        {/* Delicate floating golden motes */}
        {motes.map((mote) => (
          <span
            key={mote.id}
            className="css-mote-float absolute rounded-full"
            style={
              {
                left: mote.left,
                bottom: mote.bottom,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                backgroundColor: mote.color,
                boxShadow: `0 0 ${mote.size * 4}px ${mote.color}`,
                '--mote-duration': mote.duration,
                '--mote-delay': mote.delay,
                '--mote-drift-x': mote.driftX,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
}
