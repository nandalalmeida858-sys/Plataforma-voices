import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { ConfigNotice } from '../components/ConfigNotice';
import { LoginAtmosphericBackground } from '../components/LoginAtmosphericBackground';
import { ThemeSelector } from '../components/ThemeSelector';
import { VoicersLoader } from '../components/VoicersLoader';
import { useAuth } from '../contexts/AuthContext';

export function ResetPasswordPage() {
  const { isConfigured, configError, session, loading, updatePassword } =
    useAuth();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 6) {
      setErrorMessage('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('As duas senhas precisam ser iguais.');
      return;
    }

    setSubmitting(true);
    const { error } = await updatePassword(newPassword);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    setSuccessMessage('Senha atualizada com sucesso! Redirecionando...');
    window.setTimeout(() => {
      navigate('/inicio', { replace: true });
    }, 1500);
  };

  return (
    <div className="relative min-h-screen bg-surface vozes-ambient-canvas text-on-surface flex flex-col overflow-hidden">
      <LoginAtmosphericBackground />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-5 lg:px-8 pt-5 flex items-center justify-end">
        <ThemeSelector compact />
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-8">
        <div className="w-full max-w-md flex flex-col gap-6 animate-vozes-enter">
          <header className="flex flex-col items-center text-center gap-3">
            <div
              className="w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-lg"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
              }}
            >
              <AudioLines className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Redefinir senha
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Escolha uma nova senha para acessar a plataforma Voicers.
            </p>
          </header>

          {!isConfigured && configError && <ConfigNotice message={configError} />}

          <section className="bg-surface-container-low/95 backdrop-blur-md rounded-2xl p-6 border border-outline-variant/70 vozes-card flex flex-col gap-5">
            {loading ? (
              <div className="flex justify-center py-4">
                <VoicersLoader compact label="Validando link de recuperação..." />
              </div>
            ) : !session ? (
              <div className="flex flex-col gap-4 text-center">
                <div
                  role="alert"
                  className="rounded-lg bg-surface-container-high border border-warning/50 p-4 flex items-start gap-3 text-left"
                >
                  <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-body-md text-on-surface-variant">
                    Este link de redefinição expirou ou já foi utilizado. Volte para a tela de login e solicite um novo link.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-lg font-label text-label-lg"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                  <span>Voltar ao login</span>
                </Link>
              </div>
            ) : (
              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Nova senha
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Confirmar nova senha
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg bg-error-container p-3 flex items-start gap-2.5 text-on-error-container"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="font-body text-body-md">{errorMessage}</p>
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="rounded-lg bg-success p-3 flex items-center gap-2.5 text-on-success"
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <p className="font-title text-title-md">{successMessage}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || Boolean(successMessage)}
                  className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-lg font-label text-label-lg disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-5 h-5" aria-hidden="true" />
                      <span>Salvar nova senha</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
