import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { Footprints, Heart, Music2, Sofa } from 'lucide-react';
import type { CoupleActionMode, CoupleControlState } from '@/src/scene/characters/types';
import type { CelebrationPhase, SurprisePhase } from '@/src/types/experience';

interface CoupleControlsHUDProps {
  coupleControlRef: RefObject<CoupleControlState>;
  activeAction: CoupleActionMode;
  onToggleAction: (mode: Exclude<CoupleActionMode, 'none'>) => void;
  onAutoCancelPose: () => void;
  celebrationPhase: CelebrationPhase;
  surprisePhase: SurprisePhase;
  selectedPhotoIndex: number | null;
  forceHidden?: boolean;
}

const ACTION_BUTTONS: {
  id: Exclude<CoupleActionMode, 'none'>;
  label: string;
  Icon: typeof Heart;
}[] = [
  { id: 'hug', label: 'Hug', Icon: Heart },
  { id: 'dance', label: 'Dance', Icon: Music2 },
  { id: 'sit', label: 'Sit', Icon: Sofa },
  { id: 'run', label: 'Run', Icon: Footprints },
];

/**
 * Interactive hand-in-hand couple controls shown when exploring the island:
 * - Bottom-left translucent virtual joystick (touch + mouse drag with pointer capture)
 * - Keyboard WASD / Arrow keys movement support
 * - Bottom-right 2x2 action pill cluster: Hug, Dance, Sit, Run
 */
export function CoupleControlsHUD({
  coupleControlRef,
  activeAction,
  onToggleAction,
  onAutoCancelPose,
  celebrationPhase,
  surprisePhase,
  selectedPhotoIndex,
  forceHidden = false,
}: CoupleControlsHUDProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pointerVecRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const activeActionRef = useRef(activeAction);
  const onAutoCancelPoseRef = useRef(onAutoCancelPose);
  activeActionRef.current = activeAction;
  onAutoCancelPoseRef.current = onAutoCancelPose;

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Hide cleanly during full-screen modals, photo gallery, theatre, countdown, or wheel ride
  const isObstructed =
    forceHidden ||
    surprisePhase === 'letter' ||
    surprisePhase === 'gallery' ||
    surprisePhase === 'finale' ||
    selectedPhotoIndex !== null ||
    celebrationPhase === 'countdown';

  const commitCombinedVector = useCallback(() => {
    const keys = keysRef.current;
    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky -= 1;

    if (kx !== 0 && ky !== 0) {
      const inv = 1 / Math.SQRT2;
      kx *= inv;
      ky *= inv;
    }

    const px = pointerVecRef.current.x;
    const py = pointerVecRef.current.y;
    const usePointer = Math.hypot(px, py) > 0.01;
    const fx = usePointer ? px : kx;
    const fy = usePointer ? py : ky;

    coupleControlRef.current.moveX = fx;
    coupleControlRef.current.moveY = fy;

    // Reflect keyboard vector subtly on the thumb knob when not dragging with pointer
    if (!usePointer && padRef.current) {
      const maxR = Math.max(24, padRef.current.clientWidth * 0.34);
      setKnobOffset({ x: kx * maxR, y: -ky * maxR });
    }

    // Clear stationary pose highlight immediately when user starts walking/running
    if (
      Math.hypot(fx, fy) > 0.08 &&
      (activeActionRef.current === 'hug' ||
        activeActionRef.current === 'sit' ||
        activeActionRef.current === 'dance')
    ) {
      coupleControlRef.current.action = 'none';
      onAutoCancelPoseRef.current();
    }
  }, [coupleControlRef]);

  // Reset input vectors cleanly if controls become hidden
  useEffect(() => {
    if (!isObstructed) return;
    keysRef.current.clear();
    pointerVecRef.current.x = 0;
    pointerVecRef.current.y = 0;
    coupleControlRef.current.moveX = 0;
    coupleControlRef.current.moveY = 0;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
  }, [isObstructed, coupleControlRef]);

  // Global WASD / Arrow keys listener + blur safety reset
  useEffect(() => {
    if (isObstructed) return;

    const isMovementKey = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight';

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || !isMovementKey(e.code)) return;
      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (!keysRef.current.has(e.code)) {
        keysRef.current.add(e.code);
        commitCombinedVector();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!isMovementKey(e.code)) return;
      if (keysRef.current.delete(e.code)) {
        commitCombinedVector();
      }
    };

    const handleBlur = () => {
      keysRef.current.clear();
      pointerVecRef.current.x = 0;
      pointerVecRef.current.y = 0;
      coupleControlRef.current.moveX = 0;
      coupleControlRef.current.moveY = 0;
      activePointerIdRef.current = null;
      setIsDragging(false);
      setKnobOffset({ x: 0, y: 0 });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isObstructed, commitCombinedVector, coupleControlRef]);

  const updatePointerStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(24, rect.width * 0.34);

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnobOffset({ x: dx, y: dy });
    pointerVecRef.current.x = dx / maxR;
    pointerVecRef.current.y = -(dy / maxR);
    commitCombinedVector();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updatePointerStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    updatePointerStick(e.clientX, e.clientY);
  };

  const releasePointerStick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerVecRef.current.x = 0;
    pointerVecRef.current.y = 0;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    commitCombinedVector();
  };

  if (isObstructed) {
    return null;
  }

  return (
    <>
      {/* Bottom-left translucent virtual joystick */}
      <div className="pointer-events-none fixed bottom-[calc(5.1rem+env(safe-area-inset-bottom))] left-3 z-20 sm:bottom-5 sm:left-5">
        <div
          ref={padRef}
          role="application"
          aria-label="Move couple joystick"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={releasePointerStick}
          onPointerCancel={releasePointerStick}
          className={`pointer-events-auto relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border transition-colors sm:h-[112px] sm:w-[112px] ${
            isDragging
              ? 'border-[#ffe29a]/75 bg-[rgba(24,28,68,0.5)] shadow-[0_0_28px_rgba(245,213,131,0.28)]'
              : 'border-white/32 bg-[rgba(14,18,46,0.38)] shadow-[0_8px_28px_rgba(2,4,16,0.48)] hover:border-white/50'
          }`}
        >
          {/* Subtle inner guide ring */}
          <div className="pointer-events-none h-11 w-11 rounded-full border border-white/15 sm:h-12 sm:w-12" />
          {/* Movable thumb knob */}
          <div
            className={`pointer-events-none absolute h-10 w-10 rounded-full border shadow-[0_4px_18px_rgba(4,6,22,0.55)] transition-transform duration-75 sm:h-11 sm:w-11 ${
              isDragging
                ? 'border-[#fff1c2]/90 bg-[rgba(245,213,131,0.68)]'
                : 'border-white/60 bg-[rgba(200,214,255,0.48)]'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Bottom-right 2x2 action pill grid: Hug, Dance, Sit, Run */}
      <div
        role="group"
        aria-label="Couple actions"
        className="pointer-events-auto fixed bottom-[calc(5.1rem+env(safe-area-inset-bottom))] right-3 z-20 grid grid-cols-2 gap-2 sm:bottom-5 sm:right-5 sm:gap-2.5"
      >
        {ACTION_BUTTONS.map(({ id, label, Icon }) => {
          const isActive = activeAction === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onToggleAction(id)}
              className={`inline-flex h-10 min-w-[74px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[11px] font-medium tracking-[0.06em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe39a] sm:h-11 sm:min-w-[92px] sm:px-4 sm:text-[12px] ${
                isActive
                  ? 'border-[#f5d583]/85 bg-gradient-to-r from-[#563390]/90 to-[#2d2568]/90 text-[#fff6dc] shadow-[0_0_22px_rgba(245,213,131,0.34)]'
                  : 'border-white/24 bg-[rgba(12,15,40,0.72)] text-[#eae6f4] shadow-[0_8px_24px_rgba(2,4,16,0.45)] hover:border-[#f5d583]/55 hover:bg-[rgba(28,24,66,0.82)] hover:text-white'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#ffe08d]' : 'text-[#c9c3e8]'}`}
                strokeWidth={1.85}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtle unobtrusive movement hint on desktop */}
      <p
        className="pointer-events-none fixed bottom-1.5 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap text-[10px] tracking-[0.14em] text-[#d6d0e8]/62 sm:block"
        style={{ textShadow: '0 1px 10px rgba(4, 5, 18, 0.9)' }}
      >
        Joystick or WASD to move
      </p>
    </>
  );
}
