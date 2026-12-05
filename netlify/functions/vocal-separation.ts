/**
 * Função de servidor (Netlify Function) para preparar e acionar a separação automática
 * de vocais em faixa separada (Voz principal, Backing vocals e opcionalmente Instrumental).
 *
 * Regras de segurança:
 * - Nunca usa chaves secretas no navegador.
 * - Exige token JWT válido do Supabase Auth e verifica `public.profiles.is_admin = true`.
 * - Retorna `not_configured` (HTTP 503 no POST / HTTP 200 no GET) enquanto nenhum provedor
 *   externo estiver configurado em variáveis de ambiente do servidor.
 */

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
}

interface NetlifyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jsonResponse(statusCode: number, data: unknown): NetlifyResponse {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(data),
  };
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isSafeStoragePath(storagePath: string): boolean {
  if (!storagePath || storagePath.length > 300) return false;
  if (storagePath.includes('..') || storagePath.startsWith('/')) return false;
  return /^(principal|guias)\/[a-zA-Z0-9._-]+$/.test(storagePath);
}

async function verifyAdminCaller(
  authHeader: string | undefined
): Promise<{ ok: true; userId: string } | { ok: false; status: number; message: string }> {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).replace(/\/$/, '');
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey) {
    return {
      ok: false,
      status: 500,
      message: 'Configuração do Supabase ausente no servidor.',
    };
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      message: 'Token de autenticação ausente.',
    };
  }

  const jwt = authHeader.slice('Bearer '.length).trim();
  if (!jwt) {
    return { ok: false, status: 401, message: 'Token de autenticação inválido.' };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${jwt}`,
    },
  });

  if (!userRes.ok) {
    return {
      ok: false,
      status: 401,
      message: 'Sessão inválida ou expirada.',
    };
  }

  const userData = (await userRes.json()) as { id?: string };
  if (!userData.id || !UUID_REGEX.test(userData.id)) {
    return { ok: false, status: 401, message: 'Usuário não identificado.' };
  }

  const profileRes = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userData.id)}&select=is_admin`,
    {
      method: 'GET',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${jwt}`,
      },
    }
  );

  if (!profileRes.ok) {
    return {
      ok: false,
      status: 403,
      message: 'Não foi possível validar a permissão de administrador.',
    };
  }

  const profiles = (await profileRes.json()) as Array<{ is_admin?: boolean }>;
  if (!profiles[0]?.is_admin) {
    return {
      ok: false,
      status: 403,
      message: 'Apenas a conta administradora pode gerenciar a separação automática.',
    };
  }

  return { ok: true, userId: userData.id };
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const authHeader =
    event.headers.authorization || event.headers.Authorization;

  const authCheck = await verifyAdminCaller(authHeader);
  if (!authCheck.ok) {
    return jsonResponse(authCheck.status, { error: authCheck.message });
  }

  const provider = (process.env.VOCAL_SEPARATION_PROVIDER || '').trim();
  const apiKey = (process.env.VOCAL_SEPARATION_API_KEY || '').trim();
  const endpoint = (process.env.VOCAL_SEPARATION_ENDPOINT || '').trim();

  const isConfigured = Boolean(provider && apiKey);

  if (event.httpMethod === 'GET') {
    return jsonResponse(200, {
      configured: isConfigured,
      provider: isConfigured ? provider : null,
      status: isConfigured ? 'queued' : 'not_configured',
      message: isConfigured
        ? `Provedor "${provider}" configurado no servidor e pronto para processar.`
        : 'Separação automática não configurada. Defina um provedor no servidor quando quiser habilitar ou envie as guias manualmente.',
    });
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Método não permitido.' });
  }

  if (!isConfigured) {
    return jsonResponse(503, {
      configured: false,
      provider: null,
      status: 'not_configured',
      message:
        'Separação automática não configurada. Conecte um provedor nas variáveis de ambiente do servidor ou envie as guias manualmente.',
    });
  }

  let parsedBody: { songId?: string; sourceAudioPath?: string };
  try {
    parsedBody = JSON.parse(event.body || '{}') as {
      songId?: string;
      sourceAudioPath?: string;
    };
  } catch {
    return jsonResponse(400, { error: 'Corpo da requisição inválido.' });
  }

  const songId = (parsedBody.songId || '').trim();
  const sourceAudioPath = (parsedBody.sourceAudioPath || '').trim();

  if (!UUID_REGEX.test(songId)) {
    return jsonResponse(400, { error: 'Identificador da música inválido.' });
  }

  if (!isSafeStoragePath(sourceAudioPath)) {
    return jsonResponse(400, { error: 'Caminho do áudio principal inválido.' });
  }

  if (endpoint && !isSafeExternalHttpsUrl(endpoint)) {
    return jsonResponse(500, {
      error:
        'A URL configurada em VOCAL_SEPARATION_ENDPOINT não é um endereço HTTPS externo válido.',
    });
  }

  // Estrutura preparada para envio ao provedor externo selecionado e registro em public.separation_jobs.
  // Exige também SUPABASE_SERVICE_ROLE_KEY para gerar URL assinada temporária ao worker externo
  // e gravar os arquivos separados de volta no bucket song-audio.
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!serviceRoleKey || !endpoint) {
    return jsonResponse(503, {
      configured: false,
      provider,
      status: 'not_configured',
      message:
        'Separação automática parcialmente configurada: informe também VOCAL_SEPARATION_ENDPOINT e SUPABASE_SERVICE_ROLE_KEY no servidor para processar em segundo plano.',
    });
  }

  return jsonResponse(202, {
    configured: true,
    provider,
    status: 'queued',
    message:
      'Solicitação validada no servidor. Conecte o adaptador específico do provedor escolhido em netlify/functions/vocal-separation.ts para iniciar o envio.',
  });
};
