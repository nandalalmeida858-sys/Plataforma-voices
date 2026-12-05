import type { TrackRole } from '../types/database';

export const MIN_SEMITONES = -3;
export const MAX_SEMITONES = 3;

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SOLFEGE_NOTES = ['Dó', 'Dó#', 'Ré', 'Mib', 'Mi', 'Fá', 'Fá#', 'Sol', 'Láb', 'Lá', 'Sib', 'Si'];

const NOTE_TO_INDEX: Record<string, { index: number; prefersFlat: boolean; isSolfege: boolean }> = {
  C: { index: 0, prefersFlat: false, isSolfege: false },
  'B#': { index: 0, prefersFlat: false, isSolfege: false },
  'C#': { index: 1, prefersFlat: false, isSolfege: false },
  DB: { index: 1, prefersFlat: true, isSolfege: false },
  D: { index: 2, prefersFlat: false, isSolfege: false },
  'D#': { index: 3, prefersFlat: false, isSolfege: false },
  EB: { index: 3, prefersFlat: true, isSolfege: false },
  E: { index: 4, prefersFlat: false, isSolfege: false },
  FB: { index: 4, prefersFlat: true, isSolfege: false },
  F: { index: 5, prefersFlat: true, isSolfege: false },
  'E#': { index: 5, prefersFlat: false, isSolfege: false },
  'F#': { index: 6, prefersFlat: false, isSolfege: false },
  GB: { index: 6, prefersFlat: true, isSolfege: false },
  G: { index: 7, prefersFlat: false, isSolfege: false },
  'G#': { index: 8, prefersFlat: false, isSolfege: false },
  AB: { index: 8, prefersFlat: true, isSolfege: false },
  A: { index: 9, prefersFlat: false, isSolfege: false },
  'A#': { index: 10, prefersFlat: false, isSolfege: false },
  BB: { index: 10, prefersFlat: true, isSolfege: false },
  B: { index: 11, prefersFlat: false, isSolfege: false },
  CB: { index: 11, prefersFlat: true, isSolfege: false },
  DO: { index: 0, prefersFlat: false, isSolfege: true },
  'DO#': { index: 1, prefersFlat: false, isSolfege: true },
  REB: { index: 1, prefersFlat: true, isSolfege: true },
  RE: { index: 2, prefersFlat: false, isSolfege: true },
  'RE#': { index: 3, prefersFlat: false, isSolfege: true },
  MIB: { index: 3, prefersFlat: true, isSolfege: true },
  MI: { index: 4, prefersFlat: false, isSolfege: true },
  FA: { index: 5, prefersFlat: true, isSolfege: true },
  'FA#': { index: 6, prefersFlat: false, isSolfege: true },
  SOLB: { index: 6, prefersFlat: true, isSolfege: true },
  SOL: { index: 7, prefersFlat: false, isSolfege: true },
  'SOL#': { index: 8, prefersFlat: false, isSolfege: true },
  LAB: { index: 8, prefersFlat: true, isSolfege: true },
  LA: { index: 9, prefersFlat: false, isSolfege: true },
  'LA#': { index: 10, prefersFlat: false, isSolfege: true },
  SIB: { index: 10, prefersFlat: true, isSolfege: true },
  SI: { index: 11, prefersFlat: false, isSolfege: true },
};

function transposeSingleToken(token: string, semitones: number): string | null {
  const cleaned = token.trim();
  if (!cleaned) return null;

  // Tenta extrair nota latina (C..B + #/b + sufixo como m, min, maj7, 7)
  const latinMatch = cleaned.match(/^([A-Ga-g])([#b♯♭]?)(.*)$/);
  if (latinMatch) {
    const letter = latinMatch[1].toUpperCase();
    const accidental = latinMatch[2].replace('♯', '#').replace('♭', 'b').toUpperCase();
    const suffix = latinMatch[3] ?? '';
    const lookup = NOTE_TO_INDEX[`${letter}${accidental}`];
    if (lookup) {
      const nextIndex = ((lookup.index + semitones) % 12 + 12) % 12;
      const useFlat = semitones < 0 || (semitones === 0 && lookup.prefersFlat) || accidental === 'B';
      const noteName = useFlat ? FLAT_NOTES[nextIndex] : SHARP_NOTES[nextIndex];
      return `${noteName}${suffix}`;
    }
  }

  // Tenta extrair solfejo em português (Dó, Ré, Mi, Fá, Sol, Lá, Si)
  const normalized = cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const solfegeMatch = normalized.match(/^(Sol|Do|Re|Mi|Fa|La|Si)([#b♯♭]?)(.*)$/i);
  if (solfegeMatch) {
    const base = solfegeMatch[1].toUpperCase();
    const accidental = solfegeMatch[2].replace('♯', '#').replace('♭', 'b').toUpperCase();
    const suffix = solfegeMatch[3] ?? '';
    const lookup = NOTE_TO_INDEX[`${base}${accidental}`];
    if (lookup) {
      const nextIndex = ((lookup.index + semitones) % 12 + 12) % 12;
      return `${SOLFEGE_NOTES[nextIndex]}${suffix}`;
    }
  }

  return null;
}

export function transposeKey(
  originalKey: string | null | undefined,
  semitones: number
): string | null {
  if (!originalKey || !originalKey.trim()) return null;
  if (semitones === 0) return originalKey.trim();

  const parts = originalKey.trim().split('/');
  const transposedParts = parts.map((part) => transposeSingleToken(part, semitones));
  if (transposedParts.some((p) => p === null)) {
    return null;
  }
  return transposedParts.join('/');
}

export function formatSemitoneDelta(semitones: number): string {
  if (semitones === 0) return 'Tom original';
  const tones = Math.abs(semitones) / 2;
  const tonesFormatted = Number.isInteger(tones)
    ? String(tones)
    : tones.toFixed(1).replace('.', ',');
  const sign = semitones > 0 ? '+' : '−';
  const toneUnit = tones === 1 ? 'tom' : 'tons';
  const stUnit = Math.abs(semitones) === 1 ? 'semitom' : 'semitons';
  return `${sign}${tonesFormatted} ${toneUnit} (${sign}${Math.abs(semitones)} ${stUnit})`;
}

export function inferTrackRole(
  explicitRole: TrackRole | null | undefined,
  guideName: string
): TrackRole {
  if (explicitRole) return explicitRole;
  const lower = guideName.toLowerCase();
  if (
    lower.includes('backing') ||
    lower.includes('apoio') ||
    lower.includes('coro') ||
    lower.includes('segunda') ||
    lower.includes('terceira') ||
    lower.includes('harmonia') ||
    lower.includes('voz 2') ||
    lower.includes('voz 3')
  ) {
    return 'backing_vocals';
  }
  if (
    lower.includes('ministro') ||
    lower.includes('principal') ||
    lower.includes('guia 1') ||
    lower.includes('voz 1') ||
    lower.includes('lead')
  ) {
    return 'voz_principal';
  }
  if (lower.includes('instrumental') || lower.includes('playback') || lower.includes('base')) {
    return 'instrumental';
  }
  if (lower.includes('vocais completos') || lower.includes('todas as vozes')) {
    return 'vocais_completos';
  }
  return 'outro';
}

export function getTrackRoleLabel(role: TrackRole | 'audio_principal'): string {
  switch (role) {
    case 'audio_principal':
      return 'Áudio principal';
    case 'voz_principal':
      return 'Voz principal';
    case 'backing_vocals':
      return 'Backing vocals';
    case 'instrumental':
      return 'Instrumental (base)';
    case 'vocais_completos':
      return 'Vocais completos';
    default:
      return 'Guia vocal';
  }
}
