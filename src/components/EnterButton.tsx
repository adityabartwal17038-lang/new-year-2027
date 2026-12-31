import { ArrowRight } from 'lucide-react';

interface EnterButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Primary call-to-action button with subtle golden outer aura,
 * smooth horizontal light sheen on hover, and tactile pressed feedback.
 */
export function EnterButton({ label, onClick, disabled = false }: EnterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="enter-btn group relative inline-flex h-12 cursor-pointer items-center justify-center gap-3 overflow-hidden whitespace-nowrap rounded-full border border-[#dfb45e]/55 bg-[rgba(15,14,38,0.78)] px-8 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#f9e9bd] shadow-[0_0_28px_rgba(223,180,94,0.16),inset_0_1px_0_rgba(255,246,220,0.22)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#f5dc9f]/90 hover:bg-[rgba(26,20,56,0.9)] hover:text-[#fffaf0] hover:shadow-[0_0_40px_rgba(223,180,94,0.34),0_10px_28px_rgba(5,6,21,0.55),inset_0_1px_0_rgba(255,246,220,0.35)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615] disabled:cursor-default disabled:opacity-60 sm:h-[52px] sm:px-9"
    >
      {/* Subtle gliding shimmer sheen triggered on hover/focus */}
      <span
        aria-hidden="true"
        className="enter-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-2/3"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255, 244, 212, 0.24) 50%, transparent 100%)',
        }}
      />

      <span className="relative z-10">{label}</span>
      <ArrowRight
        className="relative z-10 h-4 w-4 text-[#f1d18a] transition-transform duration-200 ease-out group-hover:translate-x-1"
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </button>
  );
}
