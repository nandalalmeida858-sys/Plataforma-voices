import { getSupabaseClient } from './supabase';
import type { SeparationJobStatus } from '../types/database';

export interface SeparationStatusResponse {
  configured: boolean;
  provider: string | null;
  status: SeparationJobStatus;
  message: string;
  jobId?: string | null;
}

const ENDPOINT = '/.netlify/functions/vocal-separation';

async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function checkSeparationConfiguration(): Promise<SeparationStatusResponse> {
  const token = await getAccessToken();
  if (!token) {
    return {
      configured: false,
      provider: null,
      status: 'not_configured',
      message: 'Entre como administrador para verificar a separação automática.',
    };
  }

  try {
    const res = await fetch(ENDPOINT, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 404) {
      return {
        configured: false,
        provider: null,
        status: 'not_configured',
        message:
          'Separação automática não configurada neste ambiente (função de servidor inativa no modo somente Vite).',
      };
    }

    const payload = (await res.json()) as Partial<SeparationStatusResponse>;
    return {
      configured: Boolean(payload.configured),
      provider: payload.provider ?? null,
      status: payload.status ?? 'not_configured',
      message:
        payload.message ??
        'Separação automática não configurada. Conecte o provedor no servidor quando desejar habilitar.',
    };
  } catch {
    return {
      configured: false,
      provider: null,
      status: 'not_configured',
      message: 'Separação automática não configurada.',
    };
  }
}

export async function requestAutomaticSeparation(params: {
  songId: string;
  sourceAudioPath: string;
}): Promise<SeparationStatusResponse> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Sua sessão expirou. Entre novamente como administrador.');
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      songId: params.songId,
      sourceAudioPath: params.sourceAudioPath,
    }),
  });

  if (res.status === 404) {
    return {
      configured: false,
      provider: null,
      status: 'not_configured',
      message: 'Separação automática não configurada neste ambiente.',
    };
  }

  const payload = (await res.json()) as Partial<SeparationStatusResponse> & {
    error?: string;
  };

  if (!res.ok && res.status !== 503) {
    throw new Error(
      payload.error ||
        payload.message ||
        'Não foi possível iniciar a separação automática.'
    );
  }

  return {
    configured: Boolean(payload.configured),
    provider: payload.provider ?? null,
    status: payload.status ?? 'not_configured',
    message: payload.message ?? 'Separação automática não configurada.',
    jobId: payload.jobId ?? null,
  };
}

export async function pollSeparationJob(
  jobId: string
): Promise<SeparationStatusResponse> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Sua sessão expirou. Entre novamente como administrador.');
  }

  const res = await fetch(
    `${ENDPOINT}?jobId=${encodeURIComponent(jobId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const payload = (await res.json()) as Partial<SeparationStatusResponse> & {
    error?: string;
  };

  if (!res.ok && res.status !== 503) {
    throw new Error(
      payload.error ||
        payload.message ||
        'Não foi possível consultar o progresso da separação.'
    );
  }

  return {
    configured: Boolean(payload.configured),
    provider: payload.provider ?? null,
    status: payload.status ?? 'processing',
    message: payload.message ?? 'Processando separação vocal...',
    jobId: payload.jobId ?? jobId,
  };
}
