export const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.aac', '.ogg'];
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'application/ogg',
]);

export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseDurationInput(raw: string): { valid: boolean; seconds: number | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, seconds: null };

  if (/^\d+:\d{1,2}$/.test(trimmed)) {
    const [mStr, sStr] = trimmed.split(':');
    const mins = Number(mStr);
    const secs = Number(sStr);
    if (secs >= 60 || mins < 0 || secs < 0) {
      return { valid: false, seconds: null, error: 'Use o formato mm:ss (segundos entre 00 e 59).' };
    }
    return { valid: true, seconds: mins * 60 + secs };
  }

  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    if (secs < 0 || secs > 7200) {
      return { valid: false, seconds: null, error: 'Informe uma duração válida.' };
    }
    return { valid: true, seconds: secs };
  }

  return { valid: false, seconds: null, error: 'Use o formato mm:ss, por exemplo 04:35.' };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAudioFile(file: File): string | null {
  const nameLower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) => nameLower.endsWith(ext));
  const hasAllowedMime = file.type ? ALLOWED_AUDIO_MIMES.has(file.type.toLowerCase()) : false;

  if (!hasAllowedExt && !hasAllowedMime) {
    return 'Formato de arquivo inválido. Envie apenas áudios MP3, WAV, M4A, AAC ou OGG.';
  }

  if (file.size === 0) {
    return 'O arquivo selecionado está vazio.';
  }

  if (file.size > MAX_AUDIO_SIZE_BYTES) {
    return `O arquivo é grande demais (${formatFileSize(file.size)}). O limite máximo é de 25 MB.`;
  }

  return null;
}

export function readAudioFileDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      audio.removeAttribute('src');
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 4000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : null;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve(null);
    };
    audio.src = objectUrl;
  });
}

export interface LyricSection {
  label: string | null;
  isChorus: boolean;
  lines: string[];
}

export function parseLyricsBlocks(lyrics: string | null | undefined): LyricSection[] {
  if (!lyrics || !lyrics.trim()) return [];

  const rawBlocks = lyrics.replace(/\r\n/g, '\n').split(/\n\s*\n/);
  return rawBlocks
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => line.trimEnd())
        .filter((line) => line.trim().length > 0);
      if (lines.length === 0) return null;

      const first = lines[0].trim();
      const bracketMatch = /^\[(.+)\]$/.exec(first);
      const colonMatch = /^(Estrofe\s*\d*|Refrão|Pré-Refrão|Ponte|Intro|Final|Outro|Coro)\s*:?$/i.exec(first);

      if (bracketMatch) {
        const label = bracketMatch[1].trim();
        return {
          label,
          isChorus: /refr[aã]o|coro/i.test(label),
          lines: lines.slice(1),
        };
      }

      if (colonMatch && lines.length > 1) {
        const label = colonMatch[1].trim();
        return {
          label,
          isChorus: /refr[aã]o|coro/i.test(label),
          lines: lines.slice(1),
        };
      }

      return {
        label: null,
        isChorus: false,
        lines,
      };
    })
    .filter((section): section is LyricSection => section !== null && section.lines.length > 0);
}

const CHROMATIC_NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ENHARMONIC_MAP: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

export function transposeKeyLabel(originalKey: string | null | undefined, semitones: number): string | null {
  if (!originalKey || !originalKey.trim()) return null;
  const trimmed = originalKey.trim();
  const match = /^([A-G][#b]?)(.*)$/.exec(trimmed);
  if (!match) return trimmed;

  const root = match[1].charAt(0).toUpperCase() + match[1].slice(1);
  const suffix = match[2] ?? '';
  const idx = ENHARMONIC_MAP[root];
  if (idx === undefined) return trimmed;

  const nextIdx = ((idx + semitones) % 12 + 12) % 12;
  return `${CHROMATIC_NOTES[nextIdx]}${suffix}`;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Confira seus dados e tente novamente.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada ou fale com a liderança.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  }
  if (lower.includes('password should be at least')) {
    return 'A nova senha precisa ter pelo menos 6 caracteres.';
  }
  if (lower.includes('new password should be different')) {
    return 'A nova senha deve ser diferente da senha atual.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.';
  }
  return 'Não foi possível concluir a solicitação. Tente novamente em instantes.';
}
