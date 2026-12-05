let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (typeof window === 'undefined') {
    throw new Error('Áudio disponível apenas no navegador.');
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export class MetronomeEngine {
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private currentBeat = 0;
  private bpm = 72;
  private running = false;
  private onBeat?: (beat: number) => void;

  constructor(initialBpm = 72, onBeat?: (beat: number) => void) {
    this.bpm = initialBpm;
    this.onBeat = onBeat;
  }

  setBpm(nextBpm: number) {
    this.bpm = Math.max(40, Math.min(220, nextBpm));
  }

  start() {
    if (this.running) return;
    const ctx = getAudioContext();
    this.running = true;
    this.currentBeat = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  stop() {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentBeat = 0;
  }

  isRunning() {
    return this.running;
  }

  private scheduler() {
    if (!this.running || !sharedAudioCtx) return;
    const lookaheadSec = 0.1;
    while (this.nextNoteTime < sharedAudioCtx.currentTime + lookaheadSec) {
      this.scheduleClick(this.nextNoteTime, this.currentBeat);
      const secondsPerBeat = 60.0 / this.bpm;
      this.nextNoteTime += secondsPerBeat;
      this.currentBeat = (this.currentBeat + 1) % 4;
    }
  }

  private scheduleClick(time: number, beatIndex: number) {
    if (!sharedAudioCtx) return;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();

    const isAccent = beatIndex === 0;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1046 : 784, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(isAccent ? 0.24 : 0.14, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);

    osc.start(time);
    osc.stop(time + 0.075);

    if (this.onBeat) {
      const delayMs = Math.max(0, (time - sharedAudioCtx.currentTime) * 1000);
      const beatNumber = beatIndex + 1;
      window.setTimeout(() => {
        if (this.running) {
          this.onBeat?.(beatNumber);
        }
      }, delayMs);
    }
  }
}

export class ReferenceTonePlayer {
  private osc: OscillatorNode | null = null;
  private overtone: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private autoStopTimer: number | null = null;

  play(frequencyHz: number, durationSec = 5, onEnded?: () => void) {
    this.stop();
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.18, now + 0.12);
    master.gain.setValueAtTime(0.18, now + Math.max(0.2, durationSec - 0.35));
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    master.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(frequencyHz, now);
    osc1.connect(master);

    const osc2 = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(frequencyHz * 2, now);
    overtoneGain.gain.setValueAtTime(0.15, now);
    osc2.connect(overtoneGain);
    overtoneGain.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);

    this.osc = osc1;
    this.overtone = osc2;
    this.masterGain = master;

    this.autoStopTimer = window.setTimeout(() => {
      this.cleanupRefs();
      onEnded?.();
    }, durationSec * 1000);
  }

  stop() {
    if (this.autoStopTimer !== null) {
      window.clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }

    if (this.masterGain && sharedAudioCtx) {
      try {
        const now = sharedAudioCtx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        this.osc?.stop(now + 0.08);
        this.overtone?.stop(now + 0.08);
      } catch {
        // Ignore already stopped oscillator
      }
    }
    this.cleanupRefs();
  }

  private cleanupRefs() {
    this.osc = null;
    this.overtone = null;
    this.masterGain = null;
  }
}
