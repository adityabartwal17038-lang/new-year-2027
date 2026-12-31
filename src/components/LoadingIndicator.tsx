interface LoadingIndicatorProps {
  label?: string;
  progress?: number; // 0..100 measurable preload progress
  isComplete?: boolean;
  className?: string;
}

/**
 * Refined minimal horizon-line loading indicator with smooth measurable
 * progress feedback. Uses only compositor-friendly transform and opacity.
 */
export function LoadingIndicator({
  label,
  progress,
  isComplete = false,
  className = '',
}: LoadingIndicatorProps) {
  const clamped = progress !== undefined ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      className={`flex flex-col items-center gap-3 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="relative h-[2px] w-40 overflow-hidden rounded-full bg-white/15 sm:w-48">
        {isComplete ? (
          <div
            className="absolute inset-0 rounded-full transition-opacity duration-500"
            style={{
              background:
                'linear-gradient(90deg, rgba(223,180,94,0.18) 0%, rgba(249,233,189,0.96) 50%, rgba(223,180,94,0.18) 100%)',
            }}
          />
        ) : clamped !== null ? (
          <div
            className="h-full origin-left rounded-full transition-transform duration-300 ease-out"
            style={{
              transform: `scaleX(${clamped / 100})`,
              background:
                'linear-gradient(90deg, rgba(160,126,255,0.75) 0%, rgba(223,180,94,0.92) 60%, #fff2c7 100%)',
            }}
          />
        ) : (
          <div
            className="loader-track-glide absolute inset-y-0 left-0 w-1/2 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(223,180,94,0.75) 50%, #f9e9bd 80%, transparent 100%)',
            }}
          />
        )}
      </div>

      {label && (
        <span className="text-[12px] font-medium tracking-[0.14em] text-[#c3bdd2] transition-opacity duration-300">
          {clamped !== null && !isComplete ? `${label} · ${Math.round(clamped)}%` : label}
        </span>
      )}
    </div>
  );
}
