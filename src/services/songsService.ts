import { AUDIO_BUCKET, SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from '../lib/supabase';
import type { Song, SongGuide } from '../types/database';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase não configurado neste ambiente.');
  }
  return supabase;
}

export async function fetchSongs(): Promise<Song[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('songs')
    .select(
      `
      *,
      song_guides (*)
    `
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Não foi possível carregar as músicas cadastradas.');
  }

  return ((data ?? []) as Song[]).map((song) => ({
    ...song,
    song_guides: [...(song.song_guides ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function fetchSongById(songId: string): Promise<Song | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('songs')
    .select(
      `
      *,
      song_guides (*)
    `
    )
    .eq('id', songId)
    .maybeSingle();

  if (error) {
    throw new Error('Não foi possível carregar os dados desta música.');
  }

  if (!data) return null;

  const song = data as Song;
  return {
    ...song,
    song_guides: [...(song.song_guides ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  };
}

export async function getSignedAudioUrl(storagePath: string): Promise<string> {
  const client = requireSupabase();
  const { data, error } = await client.storage.from(AUDIO_BUCKET).createSignedUrl(storagePath, 3600);
  if (error || !data?.signedUrl) {
    throw new Error('Não foi possível liberar o áudio para reprodução.');
  }
  return data.signedUrl;
}

function sanitizeFilename(filename: string): string {
  const parts = filename.split('.');
  const ext = parts.length > 1 ? `.${parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '')}` : '.mp3';
  const base = parts
    .join('.')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'audio'}${ext}`;
}

export function uploadAudioWithProgress(
  file: File,
  folder: string,
  onProgress: (percent: number) => void
): Promise<{ path: string; filename: string }> {
  return new Promise(async (resolve, reject) => {
    try {
      const client = requireSupabase();
      const {
        data: { session },
      } = await client.auth.getSession();

      if (!session?.access_token) {
        reject(new Error('Sua sessão expirou. Entre novamente para enviar arquivos.'));
        return;
      }

      const uniqueId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const safeName = sanitizeFilename(file.name);
      const storagePath = `${folder}/${uniqueId}-${safeName}`;
      const encodedPath = storagePath
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');

      const endpoint = `${SUPABASE_URL.replace(/\/+$/, '')}/storage/v1/object/${AUDIO_BUCKET}/${encodedPath}`;

      const xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
      xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('Content-Type', file.type || 'audio/mpeg');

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
        } else if (xhr.status === 401 || xhr.status === 403) {
          reject(new Error('Permissão negada pelo banco/Storage. Apenas a conta administradora pode enviar arquivos.'));
        } else if (xhr.status === 413) {
          reject(new Error('Arquivo grande demais para o servidor. O limite máximo é de 25 MB.'));
        } else {
          reject(new Error('Falha ao enviar o arquivo de áudio. Verifique o formato e tente novamente.'));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Erro de conexão durante o envio do arquivo. Tente novamente.'));
      };

      xhr.send(file);
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Não foi possível iniciar o envio do arquivo.'));
    }
  });
}

export async function deleteStoragePaths(paths: Array<string | null | undefined>): Promise<void> {
  const validPaths = Array.from(
    new Set(paths.filter((p): p is string => typeof p === 'string' && p.trim().length > 0))
  );
  if (validPaths.length === 0) return;

  const client = requireSupabase();
  const { error } = await client.storage.from(AUDIO_BUCKET).remove(validPaths);
  if (error) {
    console.warn('Aviso ao limpar arquivo antigo do Storage:', error.message);
  }
}

export interface SaveSongPayload {
  title: string;
  interpreter: string | null;
  original_key: string | null;
  bpm: number | null;
  duration_seconds: number | null;
  lyrics: string | null;
  main_audio_path: string | null;
  main_audio_filename: string | null;
}

export interface GuideInput {
  id?: string;
  name: string;
  audio_path: string;
  audio_filename: string | null;
  sort_order: number;
}

export async function createSongWithGuides(
  payload: SaveSongPayload,
  guides: GuideInput[],
  userId: string
): Promise<Song> {
  const client = requireSupabase();

  const { data: createdSong, error: songError } = await client
    .from('songs')
    .insert({
      ...payload,
      created_by: userId,
    })
    .select()
    .single();

  if (songError || !createdSong) {
    throw new Error(
      songError?.message?.includes('row-level security')
        ? 'Apenas a conta administradora pode cadastrar músicas.'
        : 'Não foi possível salvar a música no banco de dados.'
    );
  }

  const song = createdSong as Song;

  if (guides.length > 0) {
    const { data: insertedGuides, error: guidesError } = await client
      .from('song_guides')
      .insert(
        guides.map((g, idx) => ({
          song_id: song.id,
          name: g.name.trim(),
          audio_path: g.audio_path,
          audio_filename: g.audio_filename,
          sort_order: idx,
        }))
      )
      .select();

    if (guidesError) {
      throw new Error('A música foi criada, mas houve erro ao salvar as guias vocais.');
    }
    song.song_guides = (insertedGuides ?? []) as SongGuide[];
  } else {
    song.song_guides = [];
  }

  return song;
}

export async function updateSongWithGuides(
  songId: string,
  payload: SaveSongPayload,
  guidesToKeepOrInsert: GuideInput[],
  guideIdsToDelete: string[]
): Promise<Song> {
  const client = requireSupabase();

  const { data: updatedSong, error: songError } = await client
    .from('songs')
    .update(payload)
    .eq('id', songId)
    .select()
    .single();

  if (songError || !updatedSong) {
    throw new Error(
      songError?.message?.includes('row-level security')
        ? 'Apenas a conta administradora pode editar músicas.'
        : 'Não foi possível atualizar os dados da música.'
    );
  }

  if (guideIdsToDelete.length > 0) {
    const { error: delError } = await client.from('song_guides').delete().in('id', guideIdsToDelete);
    if (delError) {
      throw new Error('Os dados da música foram salvos, mas não foi possível remover algumas guias.');
    }
  }

  const existingGuides = guidesToKeepOrInsert.filter((g) => Boolean(g.id));
  const newGuides = guidesToKeepOrInsert.filter((g) => !g.id);

  for (const guide of existingGuides) {
    const { error: updErr } = await client
      .from('song_guides')
      .update({
        name: guide.name.trim(),
        audio_path: guide.audio_path,
        audio_filename: guide.audio_filename,
        sort_order: guide.sort_order,
      })
      .eq('id', guide.id!);
    if (updErr) {
      throw new Error(`Não foi possível atualizar a guia "${guide.name}".`);
    }
  }

  if (newGuides.length > 0) {
    const { error: insErr } = await client.from('song_guides').insert(
      newGuides.map((g) => ({
        song_id: songId,
        name: g.name.trim(),
        audio_path: g.audio_path,
        audio_filename: g.audio_filename,
        sort_order: g.sort_order,
      }))
    );
    if (insErr) {
      throw new Error('Não foi possível salvar as novas guias vocais.');
    }
  }

  const refreshed = await fetchSongById(songId);
  return refreshed ?? (updatedSong as Song);
}

export async function deleteSongAndFiles(song: Song): Promise<void> {
  const client = requireSupabase();
  const pathsToDelete: Array<string | null | undefined> = [
    song.main_audio_path,
    ...(song.song_guides ?? []).map((g) => g.audio_path),
  ];

  const { error } = await client.from('songs').delete().eq('id', song.id);
  if (error) {
    throw new Error(
      error.message.includes('row-level security')
        ? 'Apenas a conta administradora pode remover músicas.'
        : 'Não foi possível remover a música do banco de dados.'
    );
  }

  await deleteStoragePaths(pathsToDelete);
}
