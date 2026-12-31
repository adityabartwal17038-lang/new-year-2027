/**
 * Original Web Audio celebratory music, beat-sync energy analyzer, and SFX engine.
 * - Never autoplays before explicit user interaction.
 * - Synthesizes a warm, shimmering New Year 2027 instrumental (118 BPM) with
 *   real-time beatEnergy (0..1) so 3D party lights & dance floor sync to the pulse.
 * - Also exposes clean hooks for countdown ticks, firework launches/bursts, and
 *   the grand finale chord swell.
 * - To swap in an external royalty-free MP3 later, pass a trackUrl to play().
 */

export type CelebrationAudioMode = 'ambient' | 'countdown' | 'finale';

export interface AudioSnapshot {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  hasCustomTrack: boolean;
  trackLabel: string;
  isReady: boolean;
}

const BPM = 118;
const BEAT_SEC = 60 / BPM; // ~0.508s
const STEP_SEC = BEAT_SEC / 2; // 8th-note grid

// Uplifting midnight progression: Dmaj9 -> Bm9 -> Gmaj7 -> A13sus4
const CHORDS_HZ: number[][] = [
  [293.66, 369.99, 440.0, 554.37, 659.25], // Dmaj9
  [246.94, 293.66, 369.99, 440.0, 554.37], // Bm9
  [196.0, 246.94, 293.66, 369.99],         // Gmaj7
  [220.0, 293.66, 369.99, 440.0, 493.88],  // A13sus4
];

const ARP_PATTERN = [0, 2, 1, 3, 2, 4, 3, 1];

export class CelebrationAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private isMuted = false;
  private volume = 0.65;
  private mode: CelebrationAudioMode = 'ambient';
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private lastBeatTime = 0;
  private externalAudioEl: HTMLAudioElement | null = null;
  private trackUrl: string | null = null;
  private listeners = new Set<(snap: AudioSnapshot) => void>();

  /** Real-time beat energy (0..1) read directly inside R3F useFrame with zero React re-renders */
  public beatEnergy = 0;
  public beatPulseCount = 0;

  constructor(customTrackUrl?: string) {
    this.trackUrl = customTrackUrl ?? null;
  }

  public subscribe(listener: (snap: AudioSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AudioSnapshot {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.volume,
      hasCustomTrack: Boolean(this.trackUrl),
      trackLabel: this.trackUrl ? 'Celebration Soundtrack' : 'Midnight Overture (Original Synth)',
      isReady: Boolean(this.ctx),
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.72;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);

      // Pre-generate 1.5s white noise buffer for firework crackles & hats
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return this.ctx;
  }

  public async play(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser may still block until next gesture
        return;
      }
    }

    if (this.isPlaying) return;
    this.isPlaying = true;

    if (this.trackUrl) {
      if (!this.externalAudioEl) {
        this.externalAudioEl = new Audio(this.trackUrl);
        this.externalAudioEl.loop = true;
        this.externalAudioEl.crossOrigin = 'anonymous';
      }
      this.externalAudioEl.volume = this.isMuted ? 0 : this.volume;
      try {
        await this.externalAudioEl.play();
        this.emit();
        return;
      } catch {
        // Gracefully fall back to the original Web Audio synthesizer if external URL fails
        this.externalAudioEl.pause();
        this.externalAudioEl = null;
        this.trackUrl = null;
      }
    }

    this.nextStepTime = ctx.currentTime + 0.06;
    this.startScheduler();
    this.emit();
  }

  public pause(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.externalAudioEl) {
      this.externalAudioEl.pause();
    }
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.emit();
  }

  public togglePlay(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      if (this.isMuted) {
        this.setMuted(false);
      }
      void this.play();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.externalAudioEl) {
      this.externalAudioEl.volume = muted ? 0 : this.volume;
    }
    this.emit();
  }

  public toggleMute(): void {
    const nextMuted = !this.isMuted;
    this.setMuted(nextMuted);
    // If user explicitly unmutes for the first time, gently start the celebratory soundtrack
    if (!nextMuted && !this.isPlaying) {
      void this.play();
    }
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.externalAudioEl && !this.isMuted) {
      this.externalAudioEl.volume = this.volume;
    }
    if (this.volume > 0 && this.isMuted) {
      this.isMuted = false;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
      }
    }
    this.emit();
  }

  public setMode(mode: CelebrationAudioMode): void {
    this.mode = mode;
  }

  /** Smoothly softens background music during intimate gift/letter moments */
  public setDucking(isDucked: boolean): void {
    if (!this.musicGain || !this.ctx) return;
    this.musicGain.gain.setTargetAtTime(isDucked ? 0.24 : 0.72, this.ctx.currentTime, 0.35);
  }

  /** Call once per frame inside R3F useFrame to keep beatEnergy smoothly animated */
  public sampleBeatEnergy(elapsedTime: number): number {
    if (this.isPlaying && !this.isMuted) {
      const nowSec = performance.now() / 1000;
      const targetDecay = Math.max(0, 1 - (nowSec - this.lastBeatTime) * 3.1);
      this.beatEnergy = Math.max(targetDecay, this.beatEnergy * 0.9);
    } else {
      // Gentle idle synthetic breathing pulse for silent visual elegance
      const phase = (elapsedTime / BEAT_SEC) % 1;
      const softPulse = Math.pow(Math.max(0, 1 - phase * 1.45), 2.4) * 0.42;
      this.beatEnergy = softPulse;
    }
    return this.beatEnergy;
  }

  private startScheduler(): void {
    if (this.schedulerTimer !== null) return;
    this.schedulerTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      while (this.nextStepTime < this.ctx.currentTime + 0.14) {
        this.scheduleStep(this.stepIndex, this.nextStepTime);
        this.stepIndex = (this.stepIndex + 1) % 32;
        this.nextStepTime += STEP_SEC;
      }
    }, 32);
  }

  private scheduleStep(step: number, time: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus) return;

    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = CHORDS_HZ[bar % CHORDS_HZ.length];

    // Warm shimmer pad chord on beat 1 of each bar
    if (beatInBar === 0) {
      this.playPadChord(chord, time, STEP_SEC * 7.8, this.mode === 'finale' ? 0.14 : 0.085);
    }

    // Driving soft celebration pulse kick on quarter beats during countdown/finale (lighter in ambient)
    const isQuarter = beatInBar % 2 === 0;
    if (isQuarter) {
      const kickAmp =
        this.mode === 'finale' ? 0.34 : this.mode === 'countdown' ? 0.24 : 0.11;
      this.playKick(time, kickAmp);
      this.beatEnergy = this.mode === 'finale' ? 1.0 : this.mode === 'countdown' ? 0.85 : 0.52;
      this.lastBeatTime = performance.now() / 1000;
      this.beatPulseCount += 1;
    }

    // Delicate off-beat sparkle hi-hat
    if (beatInBar % 2 === 1 && (this.mode !== 'ambient' || step % 4 === 3)) {
      this.playHat(time, this.mode === 'finale' ? 0.065 : 0.032);
    }

    // Crystalline glockenspiel / music-box arpeggio melody
    const noteIdx = ARP_PATTERN[beatInBar] % chord.length;
    const octave = this.mode === 'finale' && beatInBar % 4 === 0 ? 2 : 1;
    const arpGain = this.mode === 'finale' ? 0.11 : this.mode === 'countdown' ? 0.08 : 0.055;
    this.playBellNote(chord[noteIdx] * octave, time, STEP_SEC * 2.2, arpGain);
  }

  private playPadChord(freqs: number[], time: number, duration: number, peakGain: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.mode === 'finale' ? 2400 : 1200, time);
    filter.connect(bus);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peakGain / freqs.length, time + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    g.connect(filter);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 0.5, time);
      osc.connect(g);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  private playBellNote(freq: number, time: number, duration: number, gainAmt: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  private playKick(time: number, gainAmt: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playHat(time: number, gainAmt: number): void {
    const ctx = this.ctx;
    const bus = this.musicGain;
    if (!ctx || !bus || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);

    src.connect(hp);
    hp.connect(g);
    g.connect(bus);
    src.start(time);
    src.stop(time + 0.08);
  }

  /** Expressive crystalline chime tick for countdown 10 -> 1 */
  public triggerCountdownTick(numberLeft: number): void {
    if (this.isMuted || !this.ctx || !this.sfxGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const urgency = (10 - numberLeft) / 10;
    const baseFreq = 587.33 + urgency * 293.66; // D5 ascending cleanly to D6
    this.playSfxTone(baseFreq, now, 0.34, 0.18);
    if (numberLeft <= 3) {
      this.playSfxTone(baseFreq * 1.5, now + 0.04, 0.42, 0.12);
    }
    this.beatEnergy = 0.72 + urgency * 0.28;
    this.lastBeatTime = performance.now() / 1000;
  }

  /** Realistic filtered-noise firework pop + subtle shimmer tail */
  public triggerFireworkBurst(intensity = 0.7): void {
    if (this.isMuted || !this.ctx || !this.sfxGain || !this.noiseBuffer || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    // Low boom thump
    const boom = this.ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110 + Math.random() * 28, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.36);

    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.2 * intensity, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.45);

    // Filtered crackle tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1400 + Math.random() * 900, now);
    lp.frequency.exponentialRampToValueAtTime(320, now + 0.65);
    lp.Q.value = 0.85;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16 * intensity, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.82);
  }

  /** Triumphant shimmering New Year 2027 chord & chime fanfare */
  public triggerFinaleSwell(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const fanfare = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    fanfare.forEach((f, i) => {
      this.playSfxTone(f, now + i * 0.045, 2.8, 0.12 / Math.sqrt(i + 1));
    });
    this.beatEnergy = 1.0;
    this.lastBeatTime = performance.now() / 1000;
  }

  private playSfxTone(freq: number, time: number, duration: number, gainAmt: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  public dispose(): void {
    this.pause();
    if (this.externalAudioEl) {
      this.externalAudioEl.src = '';
      this.externalAudioEl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.listeners.clear();
  }
}

// Singleton shared across React UI and R3F 3D scene loops
export const celebrationAudio = new CelebrationAudioEngine();
