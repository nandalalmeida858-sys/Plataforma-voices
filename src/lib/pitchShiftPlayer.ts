import { SoundTouchNode } from '@soundtouchjs/audio-worklet';
import soundtouchProcessorUrl from '@soundtouchjs/audio-worklet/processor?url';

interface CachedBufferEntry {
  storagePath: string;
  buffer: AudioBuffer;
}

export type PitchEngineListener = {
  onTimeUpdate: (seconds: number) => void;
  onDurationChange: (seconds: number) => void;
  onEnded: () => void;
  onError: (message: string) => void;
  onPlayStateChange: (playing: boolean) => void;
};

/**
 * Motor de transposição em tempo real preservando o andamento (WSOLA via SoundTouch AudioWorklet).
 * Mantém um cache pequeno de AudioBuffers decodificados para alternar semitons sem recarregar o arquivo.
 */
export class PitchShiftPlayer {
  private ctx: AudioContext | null = null;
  private workletRegisteredForCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private stNode: SoundTouchNode | null = null;

  private bufferCache: CachedBufferEntry[] = [];
  private activeBuffer: AudioBuffer | null = null;
  private activeStoragePath: string | null = null;

  private isPlaying = false;
  private startOffset = 0;
  private startCtxTime = 0;
  private semitones = 0;
  private rafId: number | null = null;
  private intentionalStop = false;

  private listener: PitchEngineListener;

  constructor(listener: PitchEngineListener) {
    this.listener = listener;
  }

  private async ensureContextReady(): Promise<AudioContext> {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 1.0;
      this.gainNode.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.workletRegisteredForCtx !== this.ctx) {
      if (!this.ctx.audioWorklet) {
        throw new Error(
          'Este navegador não oferece suporte ao processamento de áudio em tempo real (AudioWorklet).'
        );
      }
      await SoundTouchNode.register(this.ctx, soundtouchProcessorUrl);
      this.workletRegisteredForCtx = this.ctx;
    }

    return this.ctx;
  }

  async prepareTrack(storagePath: string, signedUrl: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.find((entry) => entry.storagePath === storagePath);
    if (cached) {
      this.activeBuffer = cached.buffer;
      this.activeStoragePath = storagePath;
      this.listener.onDurationChange(cached.buffer.duration);
      return cached.buffer;
    }

    const ctx = await this.ensureContextReady();
    let response: Response;
    try {
      response = await fetch(signedUrl, { mode: 'cors' });
    } catch {
      throw new Error(
        'Não foi possível baixar o áudio para transposição. Verifique sua conexão ou a política CORS do armazenamento.'
      );
    }

    if (!response.ok) {
      throw new Error(
        'O link do áudio expirou ou foi bloqueado ao preparar a transposição.'
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(arrayBuffer);
    } catch {
      throw new Error(
        'Não foi possível decodificar este arquivo de áudio para mudança de tom no navegador.'
      );
    }

    this.bufferCache.push({ storagePath, buffer: decoded });
    if (this.bufferCache.length > 4) {
      this.bufferCache.shift();
    }

    this.activeBuffer = decoded;
    this.activeStoragePath = storagePath;
    this.listener.onDurationChange(decoded.duration);
    return decoded;
  }

  hasCachedTrack(storagePath: string): boolean {
    return this.bufferCache.some((entry) => entry.storagePath === storagePath);
  }

  setSemitones(nextSemitones: number) {
    this.semitones = nextSemitones;
    if (this.stNode && this.ctx) {
      this.stNode.pitchSemitones.setValueAtTime(nextSemitones, this.ctx.currentTime);
    }
  }

  getCurrentTime(): number {
    if (!this.isPlaying || !this.ctx) {
      return this.startOffset;
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.startCtxTime);
    const maxDuration = this.activeBuffer?.duration ?? Infinity;
    return Math.min(this.startOffset + elapsed, maxDuration);
  }

  async play(offsetSeconds?: number) {
    if (!this.activeBuffer) {
      throw new Error('Áudio ainda não preparado para reprodução transposta.');
    }

    const ctx = await this.ensureContextReady();
    this.teardownGraph();

    const safeOffset = Math.max(
      0,
      Math.min(offsetSeconds ?? this.startOffset, Math.max(0, this.activeBuffer.duration - 0.05))
    );

    const source = ctx.createBufferSource();
    source.buffer = this.activeBuffer;
    source.playbackRate.value = 1.0;

    const stNode = new SoundTouchNode({ context: ctx });
    stNode.playbackRate.value = 1.0;
    stNode.pitch.value = 1.0;
    stNode.pitchSemitones.value = this.semitones;
    stNode.setStretchParameters({ overlapMs: 10, sequenceMs: 0, seekWindowMs: 0, quickSeek: true });

    source.connect(stNode);
    if (this.gainNode) {
      stNode.connect(this.gainNode);
    } else {
      stNode.connect(ctx.destination);
    }

    this.intentionalStop = false;
    source.onended = () => {
      if (this.intentionalStop) return;
      this.stopProgressLoop();
      this.isPlaying = false;
      this.startOffset = 0;
      this.listener.onPlayStateChange(false);
      this.listener.onTimeUpdate(0);
      this.listener.onEnded();
    };

    this.sourceNode = source;
    this.stNode = stNode;
    this.startOffset = safeOffset;
    this.startCtxTime = ctx.currentTime;
    this.isPlaying = true;

    source.start(0, safeOffset);
    this.listener.onPlayStateChange(true);
    this.startProgressLoop();
  }

  pause() {
    if (!this.isPlaying) return;
    const current = this.getCurrentTime();
    this.teardownGraph();
    this.isPlaying = false;
    this.startOffset = current;
    this.listener.onPlayStateChange(false);
    this.listener.onTimeUpdate(current);
  }

  seek(seconds: number) {
    const duration = this.activeBuffer?.duration ?? 0;
    const clamped = Math.max(0, Math.min(seconds, duration));
    this.startOffset = clamped;
    this.listener.onTimeUpdate(clamped);

    if (this.isPlaying) {
      void this.play(clamped).catch((err) => {
        this.listener.onError(
          err instanceof Error ? err.message : 'Erro ao avançar no áudio transposto.'
        );
      });
    }
  }

  stop(resetPosition = false) {
    this.teardownGraph();
    this.isPlaying = false;
    if (resetPosition) {
      this.startOffset = 0;
      this.listener.onTimeUpdate(0);
    }
    this.listener.onPlayStateChange(false);
  }

  clearActiveTrack() {
    this.stop(true);
    this.activeBuffer = null;
    this.activeStoragePath = null;
  }

  getActiveStoragePath(): string | null {
    return this.activeStoragePath;
  }

  dispose() {
    this.teardownGraph();
    this.activeBuffer = null;
    this.activeStoragePath = null;
    this.bufferCache = [];
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => undefined);
    }
    this.ctx = null;
    this.workletRegisteredForCtx = null;
  }

  private teardownGraph() {
    this.stopProgressLoop();
    if (this.sourceNode) {
      this.intentionalStop = true;
      try {
        this.sourceNode.onended = null;
        this.sourceNode.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.sourceNode = null;
    }
    if (this.stNode) {
      try {
        this.stNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.stNode = null;
    }
  }

  private startProgressLoop() {
    this.stopProgressLoop();
    const tick = () => {
      if (!this.isPlaying) return;
      this.listener.onTimeUpdate(this.getCurrentTime());
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopProgressLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
