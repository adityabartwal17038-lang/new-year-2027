import { Volume2, VolumeX } from 'lucide-react';

interface SoundToggleProps {
  isMuted: boolean;
  onToggle: () => void;
}

/**
 * Minimal corner sound toggle prepared for future Web Audio ambiance.
 * Stage 1 intentionally toggles state silently without playing audio.
 */
export function SoundToggle({ isMuted, onToggle }: SoundToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isMuted ? 'Enable sound preference' : 'Mute sound preference'}
      aria-pressed={!isMuted}
      title={isMuted ? 'Sound off (audio arrives in a later stage)' : 'Sound on (audio arrives in a later stage)'}
      className="group fixed right-5 top-5 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[rgba(10,11,30,0.68)] text-[#e7e2d7] shadow-[0_6px_24px_rgba(3,4,14,0.45)] transition-all duration-200 hover:border-[#dfb45e]/55 hover:bg-[rgba(20,18,48,0.84)] hover:text-[#f9e9bd] hover:shadow-[0_0_24px_rgba(223,180,94,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615] sm:right-7 sm:top-7"
    >
      {isMuted ? (
        <VolumeX className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-105" strokeWidth={1.65} />
      ) : (
        <Volume2 className="h-[18px] w-[18px] text-[#f1d18a] transition-transform duration-200 group-hover:scale-105" strokeWidth={1.65} />
      )}
    </button>
  );
}
