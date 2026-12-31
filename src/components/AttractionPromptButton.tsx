import {
  BedDouble,
  Flame,
  Guitar,
  Heart,
  Home,
  Images,
  LogOut,
  Music,
  Music2,
  Ship,
  Sparkles,
} from 'lucide-react';
import { ISLAND_ATTRACTIONS, type AttractionId, type HouseActivity } from '@/src/config/attractions';

interface AttractionPromptButtonProps {
  nearbyAttraction: AttractionId | null;
  activeAttraction: AttractionId | null;
  houseActivity: HouseActivity;
  onTrigger: (id: AttractionId) => void;
  onSetHouseActivity: (act: HouseActivity) => void;
}

const ICONS: Record<AttractionId, typeof Flame> = {
  bonfire: Flame,
  theatre: Music2,
  gallery: Images,
  wheel: Sparkles,
  cruise: Ship,
  house: Home,
  heart_hug: Heart,
  dance_floor: Music,
};

const ACCENT_CLASSES: Record<AttractionId, string> = {
  bonfire:
    'border-[#ffad62]/75 from-[#6d2d1d]/92 via-[#8c3d22]/92 to-[#4a223a]/92 shadow-[0_0_28px_rgba(255,148,72,0.38)]',
  theatre:
    'border-[#db9bff]/75 from-[#432070]/92 via-[#60298c]/92 to-[#272059]/92 shadow-[0_0_28px_rgba(209,140,255,0.4)]',
  gallery:
    'border-[#f5d583]/75 from-[#4a371a]/92 via-[#614722]/92 to-[#2b204d]/92 shadow-[0_0_28px_rgba(245,213,131,0.38)]',
  wheel:
    'border-[#ff9bd4]/75 from-[#5c235e]/92 via-[#7c2e78]/92 to-[#2c2564]/92 shadow-[0_0_28px_rgba(255,126,196,0.42)]',
  cruise:
    'border-[#86dcff]/75 from-[#1a3a60]/92 via-[#1e5078]/92 to-[#232556]/92 shadow-[0_0_28px_rgba(117,214,255,0.38)]',
  house:
    'border-[#f5cf82]/75 from-[#4e2a5c]/92 via-[#6c3468]/92 to-[#2a2154]/92 shadow-[0_0_28px_rgba(245,207,130,0.4)]',
  heart_hug:
    'border-[#ff9bd4]/85 from-[#7d215b]/94 via-[#b02f7a]/94 to-[#4a1c5c]/94 shadow-[0_0_32px_rgba(255,118,196,0.5)]',
  dance_floor:
    'border-[#c49bff]/85 from-[#43217c]/94 via-[#7a2c94]/94 to-[#1f3b70]/94 shadow-[0_0_32px_rgba(196,130,255,0.48)]',
};

/**
 * Floating contextual action button(s):
 * - Near any outdoor attraction: shows its glowing entry/sit/ride button
 * - Inside the Cozy House: shows Sleep Together, Play Guitar for Her, & Exit House!
 * - Riding Giant Wheel: shows radiant LOVE U MY PANDA badge alongside Exit Wheel!
 */
export function AttractionPromptButton({
  nearbyAttraction,
  activeAttraction,
  houseActivity,
  onTrigger,
  onSetHouseActivity,
}: AttractionPromptButtonProps) {
  // Inside our cozy house: interactive Bedroom Bed & Chair Guitar Serenade controls!
  if (activeAttraction === 'house') {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2 px-4 sm:bottom-8">
        <p
          className="text-[10px] font-medium tracking-[0.28em] text-[#ffe8b6]/92 uppercase"
          style={{ textShadow: '0 2px 12px rgba(4, 5, 18, 0.92)' }}
        >
          {houseActivity === 'sleep'
            ? 'Sleeping peacefully together'
            : houseActivity === 'guitar'
              ? 'Playing guitar for her'
              : 'Inside Our House'}
        </p>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onSetHouseActivity(houseActivity === 'sleep' ? 'none' : 'sleep')}
            className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-all ${
              houseActivity === 'sleep'
                ? 'border-[#e6a4e8] bg-gradient-to-r from-[#7e3b8c] to-[#4a2b78] text-[#fff6fb] shadow-[0_0_24px_rgba(230,164,232,0.45)]'
                : 'border-white/25 bg-[rgba(22,16,48,0.86)] text-[#eee6fa] hover:border-[#e6a4e8]/65'
            }`}
          >
            <BedDouble className="h-4 w-4" aria-hidden="true" />
            <span>{houseActivity === 'sleep' ? 'Wake Up' : 'Sleep Together'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSetHouseActivity(houseActivity === 'guitar' ? 'none' : 'guitar')}
            className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-all ${
              houseActivity === 'guitar'
                ? 'border-[#ffe082] bg-gradient-to-r from-[#8c5220] to-[#5e2c52] text-[#fff6dc] shadow-[0_0_24px_rgba(255,210,115,0.45)]'
                : 'border-white/25 bg-[rgba(22,16,48,0.86)] text-[#eee6fa] hover:border-[#ffe082]/65'
            }`}
          >
            <Guitar className="h-4 w-4" aria-hidden="true" />
            <span>{houseActivity === 'guitar' ? 'Stop Guitar' : 'Play Guitar'}</span>
          </button>

          <button
            type="button"
            onClick={() => onTrigger('house')}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[rgba(12,13,34,0.84)] px-4 text-[11px] font-medium tracking-[0.1em] text-[#dcd6eb] uppercase hover:border-white/45 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit House</span>
          </button>
        </div>
      </div>
    );
  }

  // Radiant glowing "LOVE U MY PANDA" display while crackling crackers burst on the Giant Wheel!
  if (activeAttraction === 'wheel') {
    const def = ISLAND_ATTRACTIONS.wheel;
    return (
      <>
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4 text-center sm:top-24">
          <p
            className="bg-gradient-to-b from-[#fff5fa] via-[#ffb4d9] to-[#ffd97a] bg-clip-text font-serif text-[clamp(1.75rem,5vw,3.15rem)] font-semibold tracking-[0.12em] text-transparent uppercase"
            style={{
              filter:
                'drop-shadow(0 0 22px rgba(255, 118, 182, 0.72)) drop-shadow(0 0 42px rgba(255, 214, 112, 0.5))',
            }}
          >
            Love U My Panda
          </p>
        </div>

        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-4 sm:bottom-8">
          <button
            type="button"
            onClick={() => onTrigger('wheel')}
            className={`pointer-events-auto inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border bg-gradient-to-r px-6 text-[12px] font-semibold tracking-[0.14em] text-[#fff8e6] uppercase transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 ${ACCENT_CLASSES.wheel}`}
          >
            <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span>{def.activeLabel}</span>
          </button>
        </div>
      </>
    );
  }

  const targetId = activeAttraction ?? nearbyAttraction;
  if (!targetId) return null;

  const def = ISLAND_ATTRACTIONS[targetId];
  const isActive = activeAttraction === targetId;
  const Icon = ICONS[targetId];
  const label = isActive ? def.activeLabel : def.actionLabel;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-4 sm:bottom-8">
      <p
        className="mb-1.5 text-[10px] font-medium tracking-[0.28em] text-[#f5e7c4]/88 uppercase"
        style={{ textShadow: '0 2px 12px rgba(4, 5, 18, 0.92)' }}
      >
        {isActive
          ? targetId === 'cruise'
            ? 'Proposal Under the Fireworks · Sailing Around Our Island'
            : `At ${def.label}`
          : `Near ${def.label}`}
      </p>
      <button
        type="button"
        onClick={() => onTrigger(targetId)}
        className={`pointer-events-auto inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border bg-gradient-to-r px-6 text-[12px] font-semibold tracking-[0.14em] text-[#fff8e6] uppercase transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe39a] ${ACCENT_CLASSES[targetId]}`}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <span>{label}</span>
      </button>
    </div>
  );
}
