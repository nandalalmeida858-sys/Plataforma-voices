// Sintetizador leve via Web Audio API para metrônomo e notas de referência (sem áudio comercial)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export class MetronomeEngine {
  private bpm = 72;
  private isRunning = false;
  private currentBeat = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private onBeatCallback?: (beat: number) => void;

  constructor(initialBpm = 72, onBeat?: (beat: number) => void) {
    this.bpm = initialBpm;
    this.onBeatCallback = onBeat;
  }

  public setBpm(nextBpm: number) {
    this.bpm = Math.max(40, Math.min(200, Math.round(nextBpm)));
  }

  public setOnBeat(cb?: (beat: number) => void) {
    this.onBeatCallback = cb;
  }

  public start() {
    if (this.isRunning) return;
    const ctx = getAudioContext();
    this.isRunning = true;
    this.currentBeat = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentBeat = 0;
  }

  private scheduler() {
    if (!this.isRunning) return;
    const ctx = getAudioContext();
    const scheduleAheadTime = 0.12;

    while (this.nextNoteTime < ctx.currentTime + scheduleAheadTime) {
      this.scheduleClick(this.currentBeat, this.nextNoteTime);
      const secondsPerBeat = 60.0 / this.bpm;
      this.nextNoteTime += secondsPerBeat;
      this.currentBeat = (this.currentBeat + 1) % 4;
    }
  }

  private scheduleClick(beatIndex: number, time: number) {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const isAccent = beatIndex === 0;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1050 : 760, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(isAccent ? 0.32 : 0.18, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + 0.065);

    const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
    window.setTimeout(() => {
      if (this.isRunning && this.onBeatCallback) {
        this.onBeatCallback(beatIndex + 1);
      }
    }, delayMs);
  }
}

export interface ReferenceNoteOption {
  id: string;
  label: string;
  frequency: number;
}

export const REFERENCE_NOTES: ReferenceNoteOption[] = [
  { id: 'C4', label: 'Dó (C4)', frequency: 261.63 },
  { id: 'D4', label: 'Ré (D4)', frequency: 293.66 },
  { id: 'E4', label: 'Mi (E4)', frequency: 329.63 },
  { id: 'F4', label: 'Fá (F4)', frequency: 349.23 },
  { id: 'G4', label: 'Sol (G4)', frequency: 392.0 },
  { id: 'A4', label: 'Lá (A4)', frequency: 440.0 },
];

export class ReferenceTonePlayer {
  private oscPrimary: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private stopTimeout: number | null = null;

  public play(frequency: number, durationSeconds = 5, onEnded?: () => void) {
    this.stop();
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.18);
    gain.gain.setValueAtTime(0.2, now + Math.max(0.25, durationSeconds - 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(frequency, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(frequency, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.18, now);

    osc1.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSeconds + 0.05);
    osc2.stop(now + durationSeconds + 0.05);

    this.oscPrimary = osc1;
    this.oscHarmonic = osc2;
    this.masterGain = gain;

    this.stopTimeout = window.setTimeout(() => {
      this.cleanupRefs();
      onEnded?.();
    }, durationSeconds * 1000);
  }

  public stop() {
    if (this.stopTimeout !== null) {
      window.clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }
    try {
      if (this.masterGain && sharedAudioCtx) {
        const now = sharedAudioCtx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      }
      this.oscPrimary?.stop((sharedAudioCtx?.currentTime ?? 0) + 0.09);
      this.oscHarmonic?.stop((sharedAudioCtx?.currentTime ?? 0) + 0.09);
    } catch {
      // Oscillator already stopped
    }
    this.cleanupRefs();
  }

  private cleanupRefs() {
    this.oscPrimary = null;
    this.oscHarmonic = null;
    this.masterGain = null;
  }
}
