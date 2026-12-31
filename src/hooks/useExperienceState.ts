import { useCallback, useEffect, useRef, useState } from 'react';
import { celebrationAudio } from '@/src/audio/celebrationAudio';
import { CINEMATIC_SCENES, TIMING } from '@/src/config/experienceConfig';
import type {
  AudioState,
  CameraPresetId,
  CelebrationPhase,
  ExperiencePhase,
  PointerParallax,
  SurprisePhase,
} from '@/src/types/experience';
import type { CoupleActionMode, CoupleControlState } from '@/src/scene/characters/types';
import type { AttractionId, HouseActivity } from '@/src/config/attractions';
import { PLAZA_HEIGHT } from '@/src/scene/island/terrainMath';
import { isMobileViewport } from '@/src/utils/webgl';
import { getMemoryArtworkUrl } from '@/src/utils/memoryArt';

/**
 * Coordinates the full Stage 1 -> Stage 3 cinematic camera state machine:
 * - 'intro': Stage 1 starry sky landing screen
 * - 'entering': 5-scene GSAP drone flyover (with Skip Intro support)
 * - 'world': Free limited exploration around the settled final plaza view
 */
export function useExperienceState() {
  const [phase, setPhase] = useState<ExperiencePhase>('intro');
  const [isIntroReady, setIsIntroReady] = useState(false);
  const [activePreset, setActivePreset] = useState<Exclude<CameraPresetId, 'opening'>>('plaza');
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [skipRequestId, setSkipRequestId] = useState(0);
  const [characterReplayId, setCharacterReplayId] = useState(0);
  const [celebrationPhase, setCelebrationPhase] = useState<CelebrationPhase>('idle');
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [finaleBurstId, setFinaleBurstId] = useState(0);
  const [showFinaleBanner, setShowFinaleBanner] = useState(true);
  const [surprisePhase, setSurprisePhase] = useState<SurprisePhase>('closed');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() => isMobileViewport());
  const [audio, setAudio] = useState<AudioState>({
    isMuted: true,
    isAudioEngineReady: false,
  });
  const [sceneReady, setSceneReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(18);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [coupleAction, setCoupleAction] = useState<CoupleActionMode>('none');
  const [nearbyAttraction, setNearbyAttraction] = useState<AttractionId | null>(null);
  const [activeAttraction, setActiveAttraction] = useState<AttractionId | null>(null);
  const [houseActivity, setHouseActivity] = useState<HouseActivity>('none');
  const [wheelCrackerBurstId, setWheelCrackerBurstId] = useState(0);
  const [galleryInitialIndex, setGalleryInitialIndex] = useState<number | null>(null);

  const pointerRef = useRef<PointerParallax>({ x: 0, y: 0 });
  const coupleControlRef = useRef<CoupleControlState>({
    moveX: 0,
    moveY: 0,
    action: 'none',
    worldX: 0,
    worldY: PLAZA_HEIGHT + 0.115,
    worldZ: 0.2,
    isMoving: false,
  });
  const sequenceLockRef = useRef(false);
  const progressBarElRef = useRef<HTMLDivElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const giftTimerRef = useRef<number | null>(null);

  // Reactive viewport check so mobile camera composition stays accurate on rotation/resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(isMobileViewport());
    };
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Real measurable preloading of fonts, keepsake art textures & 3D scene init
  useEffect(() => {
    let cancelled = false;
    const themes = ['starlight', 'lanterns', 'moonrise', 'spark'] as const;

    const preload = async () => {
      // Pre-warm procedural memory artwork cards cleanly without blocking first paint
      for (let i = 0; i < themes.length; i++) {
        if (cancelled) return;
        await new Promise((r) => window.setTimeout(r, 90));
        getMemoryArtworkUrl(themes[i]);
        setLoadingProgress((p) => Math.max(p, 28 + (i + 1) * 12));
      }

      // Await display serif web font safely with short timeout guard
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        try {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => window.setTimeout(r, 900)),
          ]);
        } catch {
          // Proceed cleanly with system fallback font
        }
      }
      if (!cancelled) {
        setLoadingProgress((p) => Math.max(p, 92));
        window.setTimeout(() => {
          if (!cancelled) {
            setLoadingProgress(100);
            setIsIntroReady(true);
          }
        }, 260);
      }
    };

    void preload();
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        setLoadingProgress(100);
        setIsIntroReady(true);
      }
    }, Math.max(TIMING.introReadyDelayMs, 1800));

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, []);

  // Pause audio gently when tab loses visibility to respect user focus & battery
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && celebrationAudio.getSnapshot().isPlaying) {
        celebrationAudio.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  const enterExperience = useCallback(() => {
    // Guard against double-clicks or re-triggering during active sequence
    if (phase !== 'intro' || sequenceLockRef.current) return;
    sequenceLockRef.current = true;
    setActiveSceneIndex(0);
    setActivePreset('plaza');
    setPhase('entering');
  }, [phase]);

  const handleCinematicProgress = useCallback((normalizedProgress: number, elapsedSec: number) => {
    // Update progress bar transform directly to avoid 60fps React re-renders
    if (progressBarElRef.current) {
      progressBarElRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, normalizedProgress))})`;
    }

    let nextIdx = 0;
    for (let i = CINEMATIC_SCENES.length - 1; i >= 0; i--) {
      if (elapsedSec >= CINEMATIC_SCENES[i].startTime) {
        nextIdx = i;
        break;
      }
    }
    setActiveSceneIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  }, []);

  const handleCinematicComplete = useCallback(() => {
    sequenceLockRef.current = false;
    setActivePreset('plaza');
    setActiveSceneIndex(CINEMATIC_SCENES.length - 1);
    setPhase('world');
  }, []);

  const skipCinematic = useCallback(() => {
    if (phase !== 'entering') return;
    setSkipRequestId((id) => id + 1);
  }, [phase]);

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const clearGiftTimer = useCallback(() => {
    if (giftTimerRef.current !== null) {
      window.clearTimeout(giftTimerRef.current);
      giftTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearCountdownTimer();
      clearGiftTimer();
    };
  }, [clearCountdownTimer, clearGiftTimer]);

  const startCountdown = useCallback(() => {
    clearCountdownTimer();
    setCelebrationPhase('countdown');
    setCountdownValue(11); // 11 renders "GET READY"
    setShowFinaleBanner(true);
    setActivePreset('plaza');

    celebrationAudio.setMode('countdown');
    // Only starts audio on explicit user gesture if not muted
    if (!celebrationAudio.getSnapshot().isMuted) {
      void celebrationAudio.play();
    }

    let step = 11;
    countdownTimerRef.current = window.setInterval(() => {
      step -= 1;
      if (step >= 1) {
        setCountdownValue(step);
        celebrationAudio.triggerCountdownTick(step);
      } else {
        clearCountdownTimer();
        setCountdownValue(null);
        setCelebrationPhase('finale');
        setFinaleBurstId((id) => id + 1);
        setShowFinaleBanner(true);
        celebrationAudio.setMode('finale');
        celebrationAudio.triggerFinaleSwell();
      }
    }, 1000);
  }, [clearCountdownTimer]);

  const dismissFinaleBanner = useCallback(() => {
    setShowFinaleBanner(false);
  }, []);

  const openGift = useCallback(() => {
    if (surprisePhase !== 'closed') return;
    clearCountdownTimer();
    clearGiftTimer();
    setCountdownValue(null);
    setShowFinaleBanner(false);
    setSelectedPhotoIndex(null);
    // Soften background celebration gently while the gift unwraps
    celebrationAudio.setDucking(true);
    setCelebrationPhase('idle');
    setSurprisePhase('opening');

    giftTimerRef.current = window.setTimeout(() => {
      setSurprisePhase('letter');
      giftTimerRef.current = null;
    }, 1450);
  }, [surprisePhase, clearCountdownTimer, clearGiftTimer]);

  const advanceToGallery = useCallback(() => {
    clearGiftTimer();
    setSurprisePhase('gallery');
    celebrationAudio.setDucking(true);
  }, [clearGiftTimer]);

  const advanceToSurpriseFinale = useCallback(() => {
    clearGiftTimer();
    setSelectedPhotoIndex(null);
    setSurprisePhase('finale');
    setCelebrationPhase('finale');
    setShowFinaleBanner(false); // Stage 6 renders its combined emotional greeting
    setFinaleBurstId((id) => id + 1);
    celebrationAudio.setDucking(false);
    celebrationAudio.setMode('finale');
    celebrationAudio.triggerFinaleSwell();
  }, [clearGiftTimer]);

  const closeSurprise = useCallback(() => {
    clearGiftTimer();
    setSelectedPhotoIndex(null);
    setSurprisePhase('closed');
    celebrationAudio.setDucking(false);
  }, [clearGiftTimer]);

  const resetGift = useCallback(() => {
    clearGiftTimer();
    setSelectedPhotoIndex(null);
    setSurprisePhase('closed');
    celebrationAudio.setDucking(false);
    giftTimerRef.current = window.setTimeout(() => {
      setSurprisePhase('opening');
      celebrationAudio.setDucking(true);
      giftTimerRef.current = window.setTimeout(() => {
        setSurprisePhase('letter');
        giftTimerRef.current = null;
      }, 1450);
    }, 450);
  }, [clearGiftTimer]);

  const returnToIntro = useCallback(() => {
    clearCountdownTimer();
    clearGiftTimer();
    sequenceLockRef.current = false;
    setCelebrationPhase('idle');
    setCountdownValue(null);
    setSurprisePhase('closed');
    setSelectedPhotoIndex(null);
    celebrationAudio.setDucking(false);
    celebrationAudio.setMode('ambient');
    setActiveSceneIndex(0);
    setActiveAttraction(null);
    setHouseActivity('none');
    setCoupleAction('none');
    coupleControlRef.current.action = 'none';
    coupleControlRef.current.moveX = 0;
    coupleControlRef.current.moveY = 0;
    setPhase('intro');
  }, [clearCountdownTimer, clearGiftTimer]);

  const selectCameraPreset = useCallback((preset: Exclude<CameraPresetId, 'opening'>) => {
    setActivePreset(preset);
  }, []);

  const replayCharacters = useCallback(() => {
    setCoupleAction('none');
    setActiveAttraction(null);
    setHouseActivity('none');
    setGalleryInitialIndex(null);
    celebrationAudio.setDucking(false);
    coupleControlRef.current.action = 'none';
    coupleControlRef.current.moveX = 0;
    coupleControlRef.current.moveY = 0;
    setCharacterReplayId((id) => id + 1);
  }, []);

  const triggerAttraction = useCallback((id: AttractionId) => {
    setActiveAttraction((prev) => {
      if (prev === id) {
        if (id === 'theatre') celebrationAudio.setDucking(false);
        if (id === 'gallery') setGalleryInitialIndex(null);
        if (id === 'house') setHouseActivity('none');
        return null;
      }

      coupleControlRef.current.moveX = 0;
      coupleControlRef.current.moveY = 0;
      setCoupleAction('none');
      coupleControlRef.current.action = 'none';

      if (id !== 'house') {
        setHouseActivity('none');
      }

      if (id === 'theatre') {
        celebrationAudio.pause();
        celebrationAudio.setDucking(true);
      } else if (id === 'wheel') {
        setWheelCrackerBurstId((b) => b + 1);
        celebrationAudio.triggerFinaleSwell();
      } else if (id === 'gallery') {
        setGalleryInitialIndex(null);
      } else if (id === 'house') {
        setHouseActivity('none');
      }

      return id;
    });
  }, []);

  const openGalleryAtIndex = useCallback((idx: number) => {
    setGalleryInitialIndex(idx);
    setActiveAttraction('gallery');
  }, []);

  const closeActiveAttraction = useCallback(() => {
    setActiveAttraction((prev) => {
      if (prev === 'theatre') celebrationAudio.setDucking(false);
      if (prev === 'gallery') setGalleryInitialIndex(null);
      if (prev === 'house') setHouseActivity('none');
      return null;
    });
  }, []);

  const toggleCoupleAction = useCallback((mode: Exclude<CoupleActionMode, 'none'>) => {
    setCoupleAction((prev) => {
      const next: CoupleActionMode = prev === mode ? 'none' : mode;
      coupleControlRef.current.action = next;
      return next;
    });
  }, []);

  const clearCouplePose = useCallback(() => {
    setCoupleAction((prev) => {
      if (prev === 'hug' || prev === 'sit' || prev === 'dance') {
        return 'none';
      }
      return prev;
    });
  }, []);

  const toggleSound = useCallback(() => {
    celebrationAudio.toggleMute();
    const snap = celebrationAudio.getSnapshot();
    setAudio({
      isMuted: snap.isMuted,
      isAudioEngineReady: snap.isReady,
    });
  }, []);

  const handleSceneCreated = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglAvailable(false);
  }, []);

  return {
    phase,
    isIntroReady,
    activePreset,
    activeSceneIndex,
    skipRequestId,
    characterReplayId,
    celebrationPhase,
    countdownValue,
    finaleBurstId,
    showFinaleBanner,
    surprisePhase,
    selectedPhotoIndex,
    isMobile,
    audio,
    sceneReady,
    loadingProgress,
    webglAvailable,
    coupleAction,
    nearbyAttraction,
    activeAttraction,
    houseActivity,
    wheelCrackerBurstId,
    galleryInitialIndex,
    pointerRef,
    coupleControlRef,
    progressBarElRef,
    enterExperience,
    skipCinematic,
    returnToIntro,
    selectCameraPreset,
    replayCharacters,
    setNearbyAttraction,
    setHouseActivity,
    triggerAttraction,
    openGalleryAtIndex,
    closeActiveAttraction,
    toggleCoupleAction,
    clearCouplePose,
    startCountdown,
    dismissFinaleBanner,
    openGift,
    advanceToGallery,
    advanceToSurpriseFinale,
    closeSurprise,
    setSelectedPhotoIndex,
    resetGift,
    toggleSound,
    handleCinematicProgress,
    handleCinematicComplete,
    handleSceneCreated,
    handleWebGLUnavailable,
  };
}
