import { CentralPlaza } from './CentralPlaza';
import { FantasyBuildings } from './FantasyBuildings';
import { IslandTerrain } from './IslandTerrain';
import { MoonAndClouds } from './MoonAndClouds';
import { NatureFlora } from './NatureFlora';
import { MOON_WORLD_POSITION, Ocean } from './Ocean';
import { PlazaCharacters } from '@/src/scene/characters';
import {
  ConfettiSystem,
  FireworksSystem,
  PartyLightingAndFloor,
} from '@/src/scene/celebration';
import { FloatingPhotoGallery, MagicalGiftBox } from '@/src/scene/surprise';
import {
  BonfireArea,
  CozyHouse,
  GiantWheel,
  LovePandaSkyBurst,
  LuxuryCruiseShip,
  PhotoGalleryPavilion,
  RomanticIslandDecor,
  SoundTheatre,
} from '@/src/scene/attractions';
import type { CruiseDeckPose } from '@/src/scene/attractions/LuxuryCruiseShip';
import type { AttractionId, HouseActivity } from '@/src/config/attractions';
import type { GalleryPhotoItem } from '@/src/hooks/useUserPhotos';
import type { CoupleControlState } from '@/src/scene/characters/types';
import type { CelebrationPhase, SurprisePhase } from '@/src/types/experience';
import { PLAZA_HEIGHT } from './terrainMath';
import * as THREE from 'three';
import { useEffect, useMemo, useRef, type RefObject } from 'react';

interface IslandWorldProps {
  visible: boolean;
  charactersActive?: boolean;
  characterReplayId?: number;
  coupleControlRef: RefObject<CoupleControlState>;
  cruiseDeckPoseRef: RefObject<CruiseDeckPose>;
  activeAttraction: AttractionId | null;
  houseActivity: HouseActivity;
  onNearbyAttractionChange?: (id: AttractionId | null) => void;
  onRequestExitAttraction?: () => void;
  onOpenHouse?: () => void;
  crackerBurstId?: number;
  galleryPhotos: readonly GalleryPhotoItem[];
  onOpenGalleryAtIndex?: (idx: number) => void;
  celebrationPhase?: CelebrationPhase;
  finaleBurstId?: number;
  surprisePhase?: SurprisePhase;
  onOpenGift?: () => void;
  onSelectPhoto?: (index: number) => void;
  isMobile?: boolean;
  pixelRatio?: number;
}

/**
 * Orchestrates the complete Stage 2 stylized fantasy midnight island world.
 * Stays cleanly hidden during the Stage 1 opening screen so the intro stays
 * visually pristine, then reveals seamlessly as the camera glides down.
 */
export function IslandWorld({
  visible,
  charactersActive = false,
  characterReplayId = 0,
  coupleControlRef,
  cruiseDeckPoseRef,
  activeAttraction,
  houseActivity,
  onNearbyAttractionChange,
  onRequestExitAttraction,
  onOpenHouse,
  crackerBurstId = 0,
  galleryPhotos,
  onOpenGalleryAtIndex,
  celebrationPhase = 'idle',
  finaleBurstId = 0,
  surprisePhase = 'closed',
  onOpenGift,
  onSelectPhoto,
  isMobile = false,
  pixelRatio = 1,
}: IslandWorldProps) {
  const wheelSeatWorldPosRef = useRef<THREE.Vector3>(new THREE.Vector3(8.8, 3.9, -18.5));
  // Subtle atmospheric volumetric light-shaft cone descending softly over the plaza
  const beamGeo = useMemo(() => new THREE.CylinderGeometry(3.8, 10.5, 34, 32, 1, true), []);
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#9ea9ff') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            float vertical = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
            float rim = abs(dot(normalize(vNormal), normalize(vViewPos)));
            float alpha = vertical * pow(rim, 1.65) * 0.085;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      beamGeo.dispose();
      beamMat.dispose();
    };
  }, [beamGeo, beamMat]);

  return (
    <group name="stage-2-island-world" visible={visible}>
      {/* Animated shader-based midnight ocean */}
      <Ocean />

      {/* Large glowing moon & drifting stylized clouds */}
      <MoonAndClouds />

      {/* Sculpted organic island terrain, stone pathways, harbor dock, sea-stacks */}
      <IslandTerrain />

      {/* Elevated circular illuminated Central Celebration Plaza */}
      <CentralPlaza />

      {/* Stage 4 stylized 3D characters (Leo & Maya) hand-in-hand roaming & poses */}
      <PlazaCharacters
        isActive={charactersActive}
        replayId={characterReplayId}
        coupleControlRef={coupleControlRef}
        activeAttraction={activeAttraction}
        houseActivity={houseActivity}
        wheelSeatWorldPosRef={wheelSeatWorldPosRef}
        cruiseDeckPoseRef={cruiseDeckPoseRef}
        onNearbyAttractionChange={onNearbyAttractionChange}
        onRequestExitAttraction={onRequestExitAttraction}
      />

      {/* Interactive Island Attractions: Bonfire, Sound Theatre, Photo Gallery, Giant Wheel, Cruise & Cozy House */}
      <BonfireArea isActive={activeAttraction === 'bonfire'} />
      <SoundTheatre isActive={activeAttraction === 'theatre'} />
      <PhotoGalleryPavilion
        photos={galleryPhotos}
        onSelectPhoto={(idx) => onOpenGalleryAtIndex?.(idx)}
        isActive={activeAttraction === 'gallery'}
      />
      <GiantWheel
        isRiding={activeAttraction === 'wheel'}
        seatWorldPosRef={wheelSeatWorldPosRef}
      />
      <LovePandaSkyBurst active={activeAttraction === 'wheel'} burstId={crackerBurstId} />
      <LuxuryCruiseShip
        isSailing={activeAttraction === 'cruise'}
        deckPoseRef={cruiseDeckPoseRef}
      />
      <CozyHouse
        isInside={activeAttraction === 'house'}
        houseActivity={houseActivity}
        featuredPhoto={galleryPhotos[0]}
        onOpenHouse={onOpenHouse}
      />
      <RomanticIslandDecor
        isHeartActive={activeAttraction === 'heart_hug'}
        isDanceActive={activeAttraction === 'dance_floor'}
      />

      {/* Stage 5 animated neon dance floor, moving spotlight beams & dynamic party lighting */}
      <PartyLightingAndFloor
        active={charactersActive}
        celebrationPhase={celebrationPhase}
        isMobile={isMobile}
      />

      {/* Stage 5 falling colorful confetti & golden finale burst */}
      <ConfettiSystem
        active={charactersActive}
        celebrationPhase={celebrationPhase}
        finaleBurstId={finaleBurstId}
        isMobile={isMobile}
      />

      {/* Stage 5 realistic 3D fireworks system above the island + Giant Wheel & Cruise firecrackers */}
      <FireworksSystem
        active={charactersActive}
        celebrationPhase={celebrationPhase}
        finaleBurstId={finaleBurstId}
        crackerBurstId={crackerBurstId}
        isWheelRiding={activeAttraction === 'wheel'}
        isCruising={activeAttraction === 'cruise'}
        cruiseDeckPoseRef={cruiseDeckPoseRef}
        isMobile={isMobile}
        pixelRatio={pixelRatio}
      />

      {/* Stage 6 interactive 3D Magical Gift Box & Floating Photo Memory Gallery */}
      <MagicalGiftBox
        active={charactersActive}
        surprisePhase={surprisePhase}
        onOpenGift={() => onOpenGift?.()}
      />
      <FloatingPhotoGallery
        visible={charactersActive}
        surprisePhase={surprisePhase}
        onSelectPhoto={(index) => onSelectPhoto?.(index)}
      />

      {/* 5 composite fantasy buildings surrounding the plaza */}
      <FantasyBuildings />

      {/* Instanced stylized palm trees, tropical trees, glowing flora, rocks & fireflies */}
      <NatureFlora />

      {/* Soft moonlight volumetric column descending gently over the celebration plaza */}
      <mesh
        name="moonlight-shaft"
        geometry={beamGeo}
        material={beamMat}
        position={[-1.4, PLAZA_HEIGHT + 16.5, -2.6]}
        rotation={[0.08, 0, -0.1]}
        renderOrder={3}
      />

      {/* Moonlight directional key illuminating the island & ocean silhouette */}
      <directionalLight
        position={MOON_WORLD_POSITION}
        intensity={1.65}
        color="#c8d5ff"
      />
      <directionalLight
        position={[24, 16, 22]}
        intensity={0.55}
        color="#a48cff"
      />
    </group>
  );
}
