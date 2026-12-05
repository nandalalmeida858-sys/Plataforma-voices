import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  Mail,
  Shield,
} from 'lucide-react';
import { ConfigNotice } from '../components/ConfigNotice';
import { ThemeSelector } from '../components/ThemeSelector';
import { useAuth } from '../contexts/AuthContext';
import { useVozesEntrance } from '../lib/useVozesMotion';

export function LoginPage() {
  const {
    isConfigured,
    configError,
    session,
    loading: authLoading,
    signIn,
    sendPasswordReset,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useVozesEntrance(containerRef, []);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/inicio';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [showResetBox, setShowResetBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && session && isConfigured) {
      navigate(redirectTo, { replace: true });
    }
  }, [authLoading, isConfigured, navigate, redirectTo, session]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isConfigured) {
      setErrorMessage(
        configError ?? 'O Supabase não está configurado para autenticar.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage('Informe seu e-mail e sua senha para entrar.');
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    navigate(redirectTo, { replace: true });
  };

  const handleSendReset = async (e: FormEvent) => {
    e.preventDefault();
    setResetFeedback(null);

    const targetEmail = (resetEmail || email).trim();
    if (!targetEmail) {
      setResetFeedback({
        type: 'error',
        text: 'Digite o seu e-mail para receber o link de redefinição.',
      });
      return;
    }

    setResetSending(true);
    const { error } = await sendPasswordReset(targetEmail);
    setResetSending(false);

    if (error) {
      setResetFeedback({ type: 'error', text: error });
      return;
    }

    setResetFeedback({
      type: 'success',
      text: `Se o e-mail ${targetEmail} estiver cadastrado, enviaremos um link para você criar uma nova senha.`,
    });
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-surface vozes-ambient-canvas text-on-surface flex flex-col"
    >
      {/* Topo discreto com retorno e tema */}
      <header className="w-full max-w-5xl mx-auto px-5 lg:px-8 pt-5 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-md bg-surface-container-low border border-outline-variant/50 text-on-surface-variant hover:text-on-surface hover:border-primary/50 font-label text-label-md transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Apresentação</span>
        </Link>

        <ThemeSelector compact />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-5 py-8">
        <div className="w-full max-w-md flex flex-col gap-6">
          {/* Marca e boas-vindas */}
          <header data-motion="hero" className="flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/25 via-secondary-container to-electric/20 text-primary flex items-center justify-center border border-primary/30 shadow-sm">
              <AudioLines className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
                Vozes
              </h1>
              <p className="font-title text-title-md text-primary">
                Bem-vindo à equipe de louvor
              </p>
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-sm">
                Entre com sua conta para acessar as músicas, guias vocais, letras e treinos.
              </p>
            </div>
          </header>

          {!isConfigured && configError && <ConfigNotice message={configError} />}

          {/* Cartão de acesso */}
          <section
            data-motion="hero"
            aria-label="Formulário de acesso"
            className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/60 vozes-card flex flex-col gap-5"
          >
            <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
              <label className="flex flex-col gap-2 w-full">
                <span className="font-label text-label-lg text-on-surface">
                  E-mail
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!isConfigured || submitting}
                  placeholder="seu.email@igreja.org.br"
                  className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-60"
                />
              </label>

              <div className="flex flex-col gap-2 w-full">
                <label
                  htmlFor="login-password-input"
                  className="font-label text-label-lg text-on-surface"
                >
                  Senha
                </label>
                <div className="relative flex items-center">
                  <input
                    id="login-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!isConfigured || submitting}
                    placeholder="Digite sua senha"
                    className="w-full min-h-12 pl-4 pr-28 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-sm text-primary hover:bg-surface-container-high font-label text-label-md"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                        <span>Ocultar</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>Mostrar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetBox((prev) => !prev);
                    if (!resetEmail && email) setResetEmail(email);
                    setResetFeedback(null);
                  }}
                  className="py-1 text-primary hover:underline font-label text-label-md rounded-sm"
                >
                  Esqueci minha senha
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-md bg-error-container p-3.5 flex items-start gap-2.5 text-on-error-container"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-body-md">{errorMessage}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={!isConfigured || submitting}
                className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container vozes-cta-glow disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    <span>Entrando...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5" aria-hidden="true" />
                    <span>Entrar</span>
                  </>
                )}
              </button>
            </form>

            {/* Caixa de recuperação de senha */}
            {showResetBox && (
              <form
                onSubmit={handleSendReset}
                className="pt-4 border-t border-outline-variant/50 flex flex-col gap-3 animate-vozes-enter"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-title-md text-on-surface">
                    Recuperar senha
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Informe seu e-mail cadastrado para receber um link de redefinição.
                  </p>
                </div>

                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  disabled={!isConfigured || resetSending}
                  placeholder="seu.email@igreja.org.br"
                  aria-label="E-mail para recuperação de senha"
                  className="w-full min-h-11 px-4 py-2.5 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-60"
                />

                {resetFeedback && (
                  <div
                    role={resetFeedback.type === 'error' ? 'alert' : 'status'}
                    className={
                      resetFeedback.type === 'error'
                        ? 'rounded-md bg-error-container p-3 flex items-start gap-2.5 text-on-error-container'
                        : 'rounded-md bg-surface-container-high border border-success/50 p-3 flex items-start gap-2.5 text-on-surface'
                    }
                  >
                    {resetFeedback.type === 'error' ? (
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <p className="font-body text-body-md">{resetFeedback.text}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isConfigured || resetSending}
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-md disabled:opacity-50"
                >
                  {resetSending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Enviando link...</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      <span>Enviar link de recuperação</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </section>

          <footer data-motion="hero" className="flex flex-col items-center gap-3 text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              Primeiro acesso? Seu usuário é liberado pela coordenação da igreja.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container font-label text-label-md transition-colors"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Acesso administrativo</span>
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
}
