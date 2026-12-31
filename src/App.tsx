/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  AtmosphericBackdrop,
  AttractionPromptButton,
  AudioPlayerControl,
  CelebrationOverlay,
  CinematicOverlay,
  CoupleControlsHUD,
  OpeningScreen,
  PasswordGate,
  PhotoGalleryModal,
  SoundTheatreModal,
  SurpriseOverlay,
  WorldControlsDock,
} from '@/src/components';
import { useExperienceState } from '@/src/hooks/useExperienceState';
import { useUserPhotos } from '@/src/hooks/useUserPhotos';
import { ExperienceCanvas } from '@/src/scene';

export default function App() {
  const {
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
    handleCinematicProgress,
    handleCinematicComplete,
    handleSceneCreated,
    handleWebGLUnavailable,
  } = useExperienceState();

  const {
    allPhotos,
    storageNotice,
    addPhotoFiles,
    updatePhotoMeta,
    removeUserPhoto,
  } = useUserPhotos();

  const [showPasswordGate, setShowPasswordGate] = useState(false);

  const isInWorld = phase === 'world';
  const isCinematic = phase === 'entering';
  const isModalOpen = activeAttraction === 'theatre' || activeAttraction === 'gallery';

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden overscroll-none bg-[#050615] text-[#f4f1ea]">
      {/* Real-time Three.js / React Three Fiber midnight sky, island, characters, attractions, celebration & surprise */}
      <ExperienceCanvas
        phase={phase}
        activePreset={activePreset}
        isMobile={isMobile}
        skipRequestId={skipRequestId}
        characterReplayId={characterReplayId}
        coupleControlRef={coupleControlRef}
        activeAttraction={activeAttraction}
        houseActivity={houseActivity}
        onNearbyAttractionChange={setNearbyAttraction}
        onRequestExitAttraction={closeActiveAttraction}
        onOpenHouse={() => triggerAttraction('house')}
        crackerBurstId={wheelCrackerBurstId}
        galleryPhotos={allPhotos}
        onOpenGalleryAtIndex={openGalleryAtIndex}
        celebrationPhase={celebrationPhase}
        finaleBurstId={finaleBurstId}
        surprisePhase={surprisePhase}
        onOpenGift={openGift}
        onSelectPhoto={(idx) => setSelectedPhotoIndex(idx)}
        pointerRef={pointerRef}
        onCinematicProgress={handleCinematicProgress}
        onCinematicComplete={handleCinematicComplete}
        onCreated={handleSceneCreated}
        onWebGLUnavailable={handleWebGLUnavailable}
      />

      {/* CSS atmospheric gradients, fallback stars, motes, and legibility vignette */}
      <AtmosphericBackdrop
        isFallback={!webglAvailable}
        isInWorld={isInWorld || isCinematic}
      />

      {/* Accessible top-right music control */}
      <AudioPlayerControl />

      {/* Stage 1 opening intro screen (fades smoothly out as the drone descends) */}
      {phase !== 'world' && (
        <OpeningScreen
          phase={phase}
          isIntroReady={isIntroReady}
          loadingProgress={loadingProgress}
          onEnter={() => setShowPasswordGate(true)}
        />
      )}

      {/* Secret 4-digit passcode gate (1204) required after Enter Experience to access the island */}
      {phase === 'intro' && showPasswordGate && (
        <PasswordGate
          onUnlock={() => {
            setShowPasswordGate(false);
            enterExperience();
          }}
          onCancel={() => setShowPasswordGate(false)}
        />
      )}

      {/* Helpful non-blocking recovery banner if WebGL is unavailable on older devices */}
      {!webglAvailable && (
        <div
          role="alert"
          className="fixed left-1/2 top-5 z-40 w-[90vw] max-w-md -translate-x-1/2 rounded-2xl border border-[#f0d083]/35 bg-[#120e2e]/92 px-4 py-3 text-center text-[12px] leading-relaxed text-[#ece6f6] shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        >
          Your browser could not initialize 3D graphics. You can still enjoy the midnight sky,
          celebration music, countdown, personal letter, and photo memories.
        </div>
      )}

      {/* Minimal chapter indicator + Skip Intro button during cinematic flight */}
      {isCinematic && (
        <CinematicOverlay
          activeSceneIndex={activeSceneIndex}
          progressBarElRef={progressBarElRef}
          onSkip={skipCinematic}
        />
      )}

      {/* Relocated top-left Countdown button, Our House press button & compact couple reset icon */}
      {isInWorld && (
        <WorldControlsDock
          celebrationPhase={celebrationPhase}
          isHouseOpen={activeAttraction === 'house'}
          onOpenHouse={() => triggerAttraction('house')}
          onReplayCharacters={replayCharacters}
          onStartCountdown={startCountdown}
        />
      )}

      {/* Cinematic GET READY 10..1 countdown & HAPPY NEW YEAR 2027 finale typography */}
      {isInWorld && (
        <CelebrationOverlay
          celebrationPhase={celebrationPhase}
          countdownValue={countdownValue}
          showFinaleBanner={showFinaleBanner}
          onDismissBanner={dismissFinaleBanner}
          onReplayCountdown={startCountdown}
        />
      )}

      {/* Interactive gift prompt, gilded letter, gallery strip, photo viewer & finale */}
      {isInWorld &&
        !isModalOpen &&
        !nearbyAttraction &&
        activeAttraction !== 'wheel' &&
        activeAttraction !== 'house' &&
        activeAttraction !== 'cruise' &&
        activeAttraction !== 'heart_hug' &&
        activeAttraction !== 'dance_floor' && (
          <SurpriseOverlay
            surprisePhase={surprisePhase}
            celebrationPhase={celebrationPhase}
            showFinaleBanner={showFinaleBanner}
            selectedPhotoIndex={selectedPhotoIndex}
            onOpenGift={openGift}
            onAdvanceToGallery={advanceToGallery}
            onAdvanceToFinale={advanceToSurpriseFinale}
            onCloseSurprise={closeSurprise}
            onSelectPhoto={setSelectedPhotoIndex}
            onResetGift={resetGift}
          />
        )}

      {/* Contextual proximity button when near Bonfire, Sound Theatre, Gallery, Giant Wheel, Cruise Pier, or House */}
      {isInWorld && !isModalOpen && celebrationPhase !== 'countdown' && (
        <AttractionPromptButton
          nearbyAttraction={nearbyAttraction}
          activeAttraction={activeAttraction}
          houseActivity={houseActivity}
          onTrigger={triggerAttraction}
          onSetHouseActivity={setHouseActivity}
        />
      )}

      {/* Hand-in-hand roaming virtual joystick + Hug / Dance / Sit / Run controls */}
      {isInWorld && (
        <CoupleControlsHUD
          coupleControlRef={coupleControlRef}
          activeAction={coupleAction}
          onToggleAction={toggleCoupleAction}
          onAutoCancelPose={clearCouplePose}
          celebrationPhase={celebrationPhase}
          surprisePhase={surprisePhase}
          selectedPhotoIndex={selectedPhotoIndex}
          forceHidden={
            isModalOpen ||
            activeAttraction === 'wheel' ||
            activeAttraction === 'house' ||
            activeAttraction === 'cruise'
          }
        />
      )}

      {/* In-website Sound Theatre modal ("Tum Ho Toh" embed + local audio player) */}
      <SoundTheatreModal
        isOpen={isInWorld && activeAttraction === 'theatre'}
        onClose={closeActiveAttraction}
      />

      {/* Interactive Couple Photo Gallery modal (add/edit/delete personal photos, synced to 3D walls!) */}
      <PhotoGalleryModal
        isOpen={isInWorld && activeAttraction === 'gallery'}
        photos={allPhotos}
        storageNotice={storageNotice}
        onAddFiles={addPhotoFiles}
        onUpdateMeta={updatePhotoMeta}
        onRemovePhoto={removeUserPhoto}
        onClose={closeActiveAttraction}
        initialSelectedIndex={galleryInitialIndex}
      />
    </div>
  );
}
