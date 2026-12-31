import { useEffect, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { ArrowLeft, Check, Eye, EyeOff, Lock } from 'lucide-react';

interface PasswordGateProps {
  onUnlock: () => void;
  onCancel: () => void;
}

const SECRET_CODE = '1204';

/**
 * Romantic midnight-gold password gate displayed after clicking Enter Experience.
 * Entering "1204" smoothly unlocks the island entry sequence.
 */
export function PasswordGate({ onUnlock, onCancel }: PasswordGateProps) {
  const [code, setCode] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [error, setError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 18, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power3.out' },
      );
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerError = () => {
    setError(true);
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { x: -10 },
        { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.3)' },
      );
    }
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCode('');
      inputRef.current?.focus();
    }, 520);
  };

  const verify = (value: string) => {
    if (unlocked) return;
    if (value === SECRET_CODE) {
      setError(false);
      setUnlocked(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        onUnlock();
      }, 360);
    } else if (value.length === SECRET_CODE.length) {
      triggerError();
    } else {
      triggerError();
    }
  };

  const handleChange = (raw: string) => {
    if (unlocked) return;
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setCode(digits);
    setError(false);

    if (digits.length === 4) {
      if (digits === SECRET_CODE) {
        setUnlocked(true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          onUnlock();
        }, 360);
      } else {
        triggerError();
      }
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    verify(code);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="island-password-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060518]/65 px-5 backdrop-blur-md"
    >
      <div
        ref={cardRef}
        className="relative w-full max-w-sm rounded-3xl border border-[#f5d58a]/35 bg-gradient-to-b from-[#1a133c]/95 via-[#130f2f]/95 to-[#0d0a22]/96 p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.72),0_0_48px_rgba(190,115,255,0.22)] sm:p-8"
      >
        <button
          type="button"
          onClick={onCancel}
          className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-[#c9c0df] uppercase transition-colors hover:text-[#fff3d2]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div
          className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-300 ${
            unlocked
              ? 'border-[#ffe396]/80 bg-[#7a4f1b]/40 text-[#ffe8a3] shadow-[0_0_28px_rgba(255,216,120,0.55)]'
              : error
                ? 'border-[#ff7da8]/70 bg-[#5e1d3c]/45 text-[#ff9ec0]'
                : 'border-[#dfb45e]/50 bg-[#2e1e58]/60 text-[#f5d98e] shadow-[0_0_24px_rgba(218,145,255,0.28)]'
          }`}
        >
          {unlocked ? (
            <Check className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Lock className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
          )}
        </div>

        <h2
          id="island-password-title"
          className="font-display text-[1.65rem] font-medium tracking-[0.08em] text-[#fff4dc]"
        >
          {unlocked ? 'Welcome Inside' : 'Enter Secret Code'}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#cfc6e6]">
          {unlocked
            ? 'Opening your private island...'
            : 'Type the 4-digit passcode to access the island.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6">
          {/* Interactive 4-digit visual slots backed by a single real numeric input */}
          <div
            className="relative mx-auto flex max-w-[248px] items-center justify-center gap-3"
            onClick={() => inputRef.current?.focus()}
          >
            {[0, 1, 2, 3].map((idx) => {
              const char = code[idx] ?? '';
              const isFocused = !unlocked && code.length === idx;
              return (
                <div
                  key={idx}
                  className={`flex h-14 w-12 items-center justify-center rounded-xl border text-xl font-semibold transition-all ${
                    unlocked
                      ? 'border-[#ffe396] bg-[#5c4318]/45 text-[#fff6d6]'
                      : error
                        ? 'border-[#ff7da8]/80 bg-[#4b1a33]/50 text-[#ffd4e5]'
                        : isFocused
                          ? 'border-[#f5d58a] bg-[#2a1f56]/80 text-[#fff6dc] shadow-[0_0_16px_rgba(245,213,138,0.35)]'
                          : 'border-white/20 bg-[#1a1438]/85 text-[#f4ecff]'
                  }`}
                >
                  {char ? (showDigits ? char : '•') : ''}
                </div>
              );
            })}

            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={code}
              onChange={(e) => handleChange(e.target.value)}
              disabled={unlocked}
              aria-label="4-digit island passcode"
              className="absolute inset-0 h-full w-full cursor-text opacity-0"
            />
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowDigits((s) => !s);
                inputRef.current?.focus();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#b8aed4] transition-colors hover:text-[#f6e7c2]"
            >
              {showDigits ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{showDigits ? 'Hide digits' : 'Show digits'}</span>
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-[12px] font-medium text-[#ff9ec0]">
              Wrong password. Please try again.
            </p>
          )}

          <button
            type="submit"
            disabled={unlocked || code.length < 4}
            className="mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full border border-[#f5d58a]/70 bg-gradient-to-r from-[#5a327c] via-[#7c3d82] to-[#3c2d73] px-6 text-[12px] font-semibold tracking-[0.16em] text-[#fff6dc] uppercase shadow-[0_0_24px_rgba(222,150,255,0.3)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {unlocked ? 'Unlocked' : 'Unlock Island'}
          </button>
        </form>
      </div>
    </div>
  );
}
