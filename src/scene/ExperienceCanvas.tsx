import { Component, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE, getCameraPreset } from '@/src/config/experienceConfig';
import type {
  CameraPresetId,
  CelebrationPhase,
  ExperiencePhase,
  PointerParallax,
  SurprisePhase,
} from '@/src/types/experience';
import { detectWebGLSupport, getSceneQualityProfile } from '@/src/utils/webgl';
import type { AttractionId, HouseActivity } from '@/src/config/attractions';
import type { GalleryPhotoItem } from '@/src/hooks/useUserPhotos';
import type { CruiseDeckPose } from './attractions/LuxuryCruiseShip';
import type { CoupleControlState } from './characters/types';
import { AmbientParticles } from './AmbientParticles';
import { CameraRig } from './CameraRig';
import { IslandWorld } from './island/IslandWorld';
import { ShootingStars } from './ShootingStars';
import { SkyDome } from './SkyDome';
import { Starfield } from './Starfield';

interface ExperienceCanvasProps {
  phase: ExperiencePhase;
  activePreset: Exclude<CameraPresetId, 'opening'>;
  isMobile: boolean;
  skipRequestId: number;
  characterReplayId: number;
  coupleControlRef: RefObject<CoupleControlState>;
  activeAttraction: AttractionId | null;
  houseActivity: HouseActivity;
  onNearbyAttractionChange: (id: AttractionId | null) => void;
  onRequestExitAttraction: () => void;
  onOpenHouse: () => void;
  crackerBurstId: number;
  galleryPhotos: readonly GalleryPhotoItem[];
  onOpenGalleryAtIndex: (idx: number) => void;
  celebrationPhase: CelebrationPhase;
  finaleBurstId: number;
  surprisePhase: SurprisePhase;
  onOpenGift: () => void;
  onSelectPhoto: (index: number) => void;
  pointerRef: RefObject<PointerParallax>;
  onCinematicProgress: (normalizedProgress: number, elapsedSec: number) => void;
  onCinematicComplete: () => void;
  onCreated?: () => void;
  onWebGLUnavailable?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Primary React Three Fiber canvas hosting the Stage 1 sky, Stage 2 island,
 * and Stage 3 cinematic drone camera rig with mobile touch-action safety.
 */
export function ExperienceCanvas({
  phase,
  activePreset,
  isMobile,
  skipRequestId,
  characterReplayId,
  coupleControlRef,
  activeAttraction,
  houseActivity,
  onNearbyAttractionChange,
  onRequestExitAttraction,
  onOpenHouse,
  crackerBurstId,
  galleryPhotos,
  onOpenGalleryAtIndex,
  celebrationPhase,
  finaleBurstId,
  surprisePhase,
  onOpenGift,
  onSelectPhoto,
  pointerRef,
  onCinematicProgress,
  onCinematicComplete,
  onCreated,
  onWebGLUnavailable,
}: ExperienceCanvasProps) {
  const [canRender, setCanRender] = useState<boolean>(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);

  const quality = useMemo(() => getSceneQualityProfile(isMobile), [isMobile]);
  const [adaptiveDpr, setAdaptiveDpr] = useState<number>(quality.pixelRatio);
  const cleanupRef = useRef<(() => void) | null>(null);
  const cruiseDeckPoseRef = useRef<CruiseDeckPose>({
    x: 24,
    y: 3.21,
    z: 30,
    rotY: 0,
    shipX: 24,
    shipY: 0.05,
    shipZ: 30,
    isSailing: false,
  });
  const initialCamera = useMemo(() => getCameraPreset('opening', isMobile), [isMobile]);

  useEffect(() => {
    setAdaptiveDpr(quality.pixelRatio);
  }, [quality.pixelRatio]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!canRender) {
      onWebGLUnavailable?.();
    }
  }, [canRender, onWebGLUnavailable]);

  if (!canRender || contextLost) {
    return null;
  }

  const showIsland = phase !== 'intro';
  const isWarping = phase === 'entering';

  return (
    <CanvasErrorBoundary
      onError={() => {
        setCanRender(false);
        onWebGLUnavailable?.();
      }}
    >
      <div
        className="fixed inset-0 z-[1] h-full w-full touch-none select-none"
        aria-hidden={phase === 'intro'}
      >
        <Canvas
          dpr={adaptiveDpr}
          shadows={!quality.isSoftwareGl && !quality.isMobile}
          camera={{
            position: initialCamera.position,
            fov: initialCamera.fov,
            near: 0.25,
            far: 340,
          }}
          gl={{
            antialias: quality.antialias,
            powerPreference: 'high-performance',
            alpha: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.setClearColor(SCENE_PALETTE.background, 1);

            const canvasEl = gl.domElement;
            const handleLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
              onWebGLUnavailable?.();
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvasEl.addEventListener('webglcontextlost', handleLost, false);
            canvasEl.addEventListener('webglcontextrestored', handleRestored, false);
            cleanupRef.current = () => {
              canvasEl.removeEventListener('webglcontextlost', handleLost, false);
              canvasEl.removeEventListener('webglcontextrestored', handleRestored, false);
            };

            onCreated?.();
          }}
        >
          {/* Adaptive rendering resolution keeps mobile & weaker GPUs fluid */}
          <PerformanceMonitor
            bounds={() => [32, 58]}
            onDecline={() =>
              setAdaptiveDpr((prev) => Math.max(isMobile ? 0.8 : 0.9, Number((prev - 0.2).toFixed(2))))
            }
            onIncline={() =>
              setAdaptiveDpr((prev) => Math.min(quality.pixelRatio, Number((prev + 0.15).toFixed(2))))
            }
          />
          <color attach="background" args={[SCENE_PALETTE.background]} />
          <fogExp2 attach="fog" args={[SCENE_PALETTE.fog, 0.0082]} />

          {/* Warm dreamy lavender-rose ambient fill brightening the rosy-mauve island floor */}
          <hemisphereLight args={['#e5c6ff', '#65447a', 1.44]} />
          <ambientLight intensity={0.56} color="#cf9ee0" />

          <CameraRig
            phase={phase}
            activePreset={activePreset}
            isMobile={isMobile}
            skipRequestId={skipRequestId}
            finaleBurstId={finaleBurstId}
            surprisePhase={surprisePhase}
            activeAttraction={activeAttraction}
            pointerRef={pointerRef}
            coupleControlRef={coupleControlRef}
            cruiseDeckPoseRef={cruiseDeckPoseRef}
            onCinematicProgress={onCinematicProgress}
            onCinematicComplete={onCinematicComplete}
          />
          <SkyDome />
          <Starfield
            count={quality.starCount}
            pixelRatio={quality.pixelRatio}
            isWarping={isWarping}
          />
          <AmbientParticles count={quality.dustCount} pixelRatio={quality.pixelRatio} />
          <ShootingStars />

          {/* Stage 2 Island + Stage 4 Characters + Attractions + Stage 5 Celebration + Stage 6 Surprise */}
          <IslandWorld
            visible={showIsland}
            charactersActive={phase === 'world'}
            characterReplayId={characterReplayId}
            coupleControlRef={coupleControlRef}
            cruiseDeckPoseRef={cruiseDeckPoseRef}
            activeAttraction={activeAttraction}
            houseActivity={houseActivity}
            onNearbyAttractionChange={onNearbyAttractionChange}
            onRequestExitAttraction={onRequestExitAttraction}
            onOpenHouse={onOpenHouse}
            crackerBurstId={crackerBurstId}
            galleryPhotos={galleryPhotos}
            onOpenGalleryAtIndex={onOpenGalleryAtIndex}
            celebrationPhase={celebrationPhase}
            finaleBurstId={finaleBurstId}
            surprisePhase={surprisePhase}
            onOpenGift={onOpenGift}
            onSelectPhoto={onSelectPhoto}
            isMobile={isMobile}
            pixelRatio={quality.pixelRatio}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
