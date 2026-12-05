export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseDurationInput(raw: string): { valid: boolean; seconds: number | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, seconds: null };
  }

  if (/^\d{1,3}:[0-5]\d$/.test(trimmed)) {
    const [mStr, sStr] = trimmed.split(':');
    const total = Number(mStr) * 60 + Number(sStr);
    if (total <= 7200) {
      return { valid: true, seconds: total };
    }
    return { valid: false, seconds: null };
  }

  if (/^\d+$/.test(trimmed)) {
    const total = Number(trimmed);
    if (total >= 0 && total <= 7200) {
      return { valid: true, seconds: total };
    }
  }

  return { valid: false, seconds: null };
}

export function translateSupabaseError(error: unknown, fallback = 'Não foi possível concluir a solicitação.'): string {
  if (!error) return fallback;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);

  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Confira seus dados e tente novamente.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Este e-mail ainda não foi confirmado. Peça à coordenação para confirmar seu usuário no Supabase.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  }
  if (lower.includes('user not found')) {
    return 'Não encontramos uma conta com este e-mail.';
  }
  if (lower.includes('password should be at least')) {
    return 'A nova senha deve ter pelo menos 6 caracteres.';
  }
  if (lower.includes('same password') || lower.includes('different from the old password')) {
    return 'Escolha uma senha diferente da atual.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied') || lower.includes('not authorized')) {
    return 'Você não tem permissão para realizar esta ação. Apenas a conta administradora pode editar o acervo.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  if (lower.includes('object exceeded the maximum allowed size') || lower.includes('payload too large')) {
    return 'O arquivo ultrapassa o limite máximo permitido (25 MB).';
  }
  if (lower.includes('mime type') && lower.includes('not supported')) {
    return 'Formato de arquivo não aceito. Envie MP3, WAV, M4A ou OGG.';
  }

  return message || fallback;
}
