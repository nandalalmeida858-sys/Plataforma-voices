import {
  getSupabaseClient,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from './supabase';
import type { SeparationJob, SongWithGuides } from '../types/database';

export const AUDIO_BUCKET = 'song-audio';
export const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg']);
const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
]);

function isMissingSchemaArtifactError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const msg =
    'message' in error ? String((error as { message?: unknown }).message ?? '').toLowerCase() : '';
  return (
    code === '42703' ||
    code === '42P01' ||
    code === 'PGRST200' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    msg.includes('track_role') ||
    msg.includes('separation_jobs') ||
    msg.includes('song_guides') ||
    msg.includes('relationship') ||
    msg.includes('schema cache') ||
    msg.includes('column') ||
    msg.includes('created_at') ||
    msg.includes('does not exist')
  );
}

export function validateAudioFile(file: File): string | null {
  const nameLower = file.name.toLowerCase();
  const hasAllowedExtension = Array.from(ALLOWED_EXTENSIONS).some((ext) =>
    nameLower.endsWith(ext)
  );
  const hasAllowedMime =
    !file.type || ALLOWED_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasAllowedExtension || !hasAllowedMime) {
    return 'Formato de arquivo inválido. Envie apenas áudios em MP3, WAV, M4A ou OGG.';
  }

  if (file.size <= 0) {
    return 'O arquivo selecionado está vazio.';
  }

  if (file.size > MAX_AUDIO_SIZE_BYTES) {
    return 'O arquivo é grande demais. O limite máximo por áudio é 25 MB.';
  }

  return null;
}

export function detectAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      audio.removeAttribute('src');
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 5000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const duration = Number.isFinite(audio.duration)
        ? Math.round(audio.duration)
        : null;
      cleanup();
      resolve(duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    audio.src = objectUrl;
  });
}

function sanitizeFilename(filename: string): string {
  const parts = filename.split('.');
  const ext = parts.length > 1 ? `.${parts.pop()!.toLowerCase()}` : '';
  const base = parts
    .join('.')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

  return `${base || 'audio'}${ext}`;
}

export function uploadAudioWithProgress(
  file: File,
  folder: string,
  onProgress: (percent: number) => void
): Promise<{ path: string; filename: string }> {
  return new Promise(async (resolve, reject) => {
    try {
      const validationError = validateAudioFile(file);
      if (validationError) {
        reject(new Error(validationError));
        return;
      }

      const supabase = getSupabaseClient();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session?.access_token) {
        reject(
          new Error('Sua sessão expirou. Entre novamente para enviar arquivos.')
        );
        return;
      }

      const uniqueId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const cleanName = sanitizeFilename(file.name);
      const storagePath = `${folder}/${uniqueId}_${cleanName}`;
      const encodedPath = storagePath
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');

      const endpoint = `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${AUDIO_BUCKET}/${encodedPath}`;

      const xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
      xhr.setRequestHeader(
        'Authorization',
        `Bearer ${sessionData.session.access_token}`
      );
      xhr.setRequestHeader('x-upsert', 'false');
      if (file.type) {
        xhr.setRequestHeader('Content-Type', file.type);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve({ path: storagePath, filename: file.name });
        } else {
          let errMsg = 'Falha ao enviar o arquivo de áudio.';
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              message?: string;
              error?: string;
            };
            if (parsed.message) {
              errMsg = parsed.message;
            } else if (parsed.error) {
              errMsg = parsed.error;
            }
          } catch {
            // Keep fallback message
          }
          if (xhr.status === 403 || xhr.status === 401) {
            errMsg =
              'Permissão negada no Storage. Apenas a conta administradora pode enviar áudios.';
          } else if (xhr.status === 413) {
            errMsg = 'Arquivo grande demais. O limite máximo é 25 MB.';
          }
          reject(new Error(errMsg));
        }
      };

      xhr.onerror = () => {
        reject(
          new Error(
            'Erro de rede durante o envio do áudio. Verifique sua conexão e tente novamente.'
          )
        );
      };

      xhr.send(file);
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Erro inesperado ao enviar arquivo.'));
    }
  });
}

export async function removeStorageFiles(paths: string[]): Promise<void> {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  if (uniquePaths.length === 0) return;

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(AUDIO_BUCKET).remove(uniquePaths);
  if (error) {
    throw error;
  }
}

export async function createSignedAudioUrl(path: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(path, 3600);

  if (error || !data?.signedUrl) {
    throw new Error(
      error?.message ?? 'Não foi possível liberar o link protegido deste áudio.'
    );
  }
  return data.signedUrl;
}

function sortSongsNewestFirst<T extends { created_at?: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const tA = a.created_at ? Date.parse(a.created_at) : 0;
    const tB = b.created_at ? Date.parse(b.created_at) : 0;
    return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
  });
}

export async function fetchSongs(): Promise<SongWithGuides[]> {
  const supabase = getSupabaseClient();
  const { data: songsData, error: songsError } = await supabase
    .from('songs')
    .select('*');

  if (songsError) {
    throw songsError;
  }

  const guidesBySong = new Map<string, SongWithGuides['song_guides']>();
  try {
    const { data: guidesData, error: guidesError } = await supabase
      .from('song_guides')
      .select('*');

    if (!guidesError && guidesData) {
      for (const rawGuide of guidesData) {
        const songId = String((rawGuide as { song_id?: unknown }).song_id ?? '');
        if (!songId) continue;
        const list = guidesBySong.get(songId) ?? [];
        list.push(rawGuide as SongWithGuides['song_guides'][number]);
        guidesBySong.set(songId, list);
      }
    }
  } catch {
    // Mantém lista de guias vazia caso song_guides não esteja disponível
  }

  const combined = (songsData ?? []).map((song) => {
    const guides = guidesBySong.get(String((song as { id?: unknown }).id ?? '')) ?? [];
    return {
      ...song,
      song_guides: [...guides].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      ),
    };
  }) as SongWithGuides[];

  return sortSongsNewestFirst(combined);
}

export async function fetchSongById(id: string): Promise<SongWithGuides | null> {
  const supabase = getSupabaseClient();
  const { data: songData, error: songError } = await supabase
    .from('songs')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (songError) {
    throw songError;
  }

  if (!songData) return null;

  let guides: SongWithGuides['song_guides'] = [];
  try {
    const { data: guidesData, error: guidesError } = await supabase
      .from('song_guides')
      .select('*')
      .eq('song_id', id);

    if (!guidesError && guidesData) {
      guides = [...(guidesData as SongWithGuides['song_guides'])].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      );
    }
  } catch {
    guides = [];
  }

  return {
    ...songData,
    song_guides: guides,
  } as SongWithGuides;
}

export async function fetchLatestSeparationJob(
  songId: string
): Promise<SeparationJob | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('separation_jobs')
      .select('*')
      .eq('song_id', songId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return null;
    }

    return (data as SeparationJob | null) ?? null;
  } catch {
    return null;
  }
}

export async function insertSongGuidesCompatible(
  rows: Array<{
    song_id: string;
    name: string;
    track_role?: string;
    audio_path: string;
    audio_filename: string;
    sort_order: number;
  }>
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('song_guides').insert(rows);
  if (error && isMissingSchemaArtifactError(error)) {
    const baselineRows = rows.map(({ track_role: _ignored, ...rest }) => rest);
    const { error: fallbackError } = await supabase
      .from('song_guides')
      .insert(baselineRows);
    if (fallbackError) throw fallbackError;
    return;
  }
  if (error) throw error;
}

export async function deleteSongWithAudio(song: SongWithGuides): Promise<{
  storageWarning: string | null;
}> {
  const supabase = getSupabaseClient();
  const pathsToRemove: string[] = [];
  if (song.main_audio_path) {
    pathsToRemove.push(song.main_audio_path);
  }
  for (const guide of song.song_guides ?? []) {
    if (guide.audio_path) {
      pathsToRemove.push(guide.audio_path);
    }
  }

  const { error } = await supabase.from('songs').delete().eq('id', song.id);
  if (error) {
    throw error;
  }

  if (pathsToRemove.length > 0) {
    try {
      await removeStorageFiles(pathsToRemove);
    } catch {
      return {
        storageWarning:
          'A música foi removida do catálogo, mas alguns arquivos antigos não puderam ser apagados do armazenamento.',
      };
    }
  }

  return { storageWarning: null };
}
