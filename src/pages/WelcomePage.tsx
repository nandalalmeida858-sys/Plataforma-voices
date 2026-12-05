import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AudioLines,
  BookOpenText,
  Headphones,
  LogIn,
  Mic,
  Music2,
  SlidersHorizontal,
} from 'lucide-react';
import { LoginAtmosphericBackground } from '../components/LoginAtmosphericBackground';
import { ThemeSelector } from '../components/ThemeSelector';
import { useAuth } from '../contexts/AuthContext';

export function WelcomePage() {
  const { session, isConfigured, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isConfigured && session) {
      navigate('/inicio', { replace: true });
    }
  }, [isConfigured, loading, navigate, session]);

  return (
    <div className="relative min-h-screen vozes-ambient-canvas text-on-surface flex flex-col justify-between overflow-hidden">
      <LoginAtmosphericBackground />

      {/* Barra superior pública */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 lg:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl text-white flex items-center justify-center shadow-md shrink-0"
            style={{
              backgroundImage:
                'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
            }}
          >
            <AudioLines className="h-5 w-auto" aria-hidden="true" />
          </div>
          <span className="font-headline text-headline-sm text-on-surface tracking-wide">
            Voicers
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeSelector compact />
          <Link
            to="/login"
            className="voicers-btn-primary inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-lg font-label text-label-md whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Entrar</span>
          </Link>
        </div>
      </header>

      {/* Conteúdo principal de boas-vindas */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-5 lg:px-8 py-8 lg:py-12 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Texto e chamada principal */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex flex-col gap-6"
          >
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-md bg-secondary-container text-on-secondary-container border border-primary/25 font-label text-label-md">
                <Music2 className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Treinamento vocal para cantores</span>
              </span>

              <h1 className="font-display text-[2.1rem] leading-[2.45rem] lg:text-[3.1rem] lg:leading-[3.45rem] tracking-wide text-on-surface text-balance">
                Sua voz no tom certo, com segurança e harmonia.
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant max-w-xl text-pretty">
                O Voicers nasceu para transformar o jeito que cantores ensaiam — seja na igreja, em grupos vocais ou nos estudos individuais.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="voicers-btn-primary inline-flex items-center justify-center gap-2.5 min-h-12 px-7 py-3.5 rounded-xl font-label text-label-lg whitespace-nowrap"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>Entrar na plataforma</span>
              </Link>
              <span className="font-body text-body-md text-on-surface-variant">
                Acesso liberado pela coordenação da equipe.
              </span>
            </div>

            {/* Pilares objetivos */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-surface-container-low/95 rounded-xl p-3.5 border border-outline-variant/60 flex flex-col gap-1.5 vozes-card">
                <Headphones className="w-4 h-4 text-primary" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Divisão de vozes
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Ouça sua linha vocal com clareza no ensaio.
                </span>
              </div>

              <div className="bg-surface-container-low/95 rounded-xl p-3.5 border border-outline-variant/60 flex flex-col gap-1.5 vozes-card">
                <SlidersHorizontal className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Tom em tempo real
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Transposição sem alterar o andamento.
                </span>
              </div>

              <div className="bg-surface-container-low/95 rounded-xl p-3.5 border border-outline-variant/60 flex flex-col gap-1.5 vozes-card">
                <Mic className="w-4 h-4 text-tertiary" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Treino de ritmo
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Metrônomo integrado e aquecimentos.
                </span>
              </div>
            </div>
          </motion.section>

          {/* Composição visual sonora abstrata */}
          <motion.section
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Composição visual de ensaio vocal"
            className="lg:col-span-6"
          >
            <div className="relative rounded-2xl bg-surface-container-low/95 border border-primary/35 p-5 sm:p-7 vozes-player-card overflow-hidden">
              <div
                aria-hidden="true"
                className="rounded-xl bg-surface-container-lowest/95 border border-outline-variant/50 p-5 flex flex-col gap-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl text-white flex items-center justify-center shadow-md"
                      style={{
                        backgroundImage:
                          'linear-gradient(135deg, #1D63FF 0%, #FF5722 100%)',
                      }}
                    >
                      <AudioLines className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-on-surface">
                        Estúdio Voicers
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Letra · Guias · Tom · Metrônomo
                      </span>
                    </div>
                  </div>

                  <span className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-secondary-container text-on-secondary-container border border-primary/25">
                    −1,5 a +1,5 tom
                  </span>
                </div>

                {/* Ondas acústicas estilizadas */}
                <svg
                  width="480"
                  height="150"
                  viewBox="0 0 480 150"
                  className="w-full h-36 sm:h-40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="voicersWavePrimary" x1="0" y1="0" x2="480" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1D63FF" stopOpacity="0.95" />
                      <stop offset="55%" stopColor="#FF5722" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#FF9100" stopOpacity="0.95" />
                    </linearGradient>
                    <linearGradient id="voicersWaveSoft" x1="0" y1="0" x2="480" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FF9100" stopOpacity="0.35" />
                      <stop offset="50%" stopColor="#1D63FF" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#FF5722" stopOpacity="0.35" />
                    </linearGradient>
                  </defs>

                  <line x1="0" y1="75" x2="480" y2="75" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
                  <line x1="0" y1="38" x2="480" y2="38" stroke="currentColor" strokeOpacity="0.06" />
                  <line x1="0" y1="112" x2="480" y2="112" stroke="currentColor" strokeOpacity="0.06" />

                  <path
                    d="M0 78 C40 42, 72 118, 114 75 C154 34, 196 122, 240 72 C282 26, 326 126, 368 74 C408 32, 444 106, 480 72"
                    stroke="url(#voicersWaveSoft)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  <path
                    d="M0 75 C32 75, 48 30, 82 30 C116 30, 128 122, 164 122 C200 122, 212 18, 248 18 C284 18, 298 128, 332 128 C366 128, 384 42, 418 42 C446 42, 460 75, 480 75"
                    stroke="url(#voicersWavePrimary)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {[
                    { x: 36, h: 24 },
                    { x: 56, h: 42 },
                    { x: 76, h: 64 },
                    { x: 96, h: 36 },
                    { x: 116, h: 52 },
                    { x: 136, h: 74 },
                    { x: 156, h: 46 },
                    { x: 176, h: 30 },
                    { x: 196, h: 68 },
                    { x: 216, h: 92 },
                    { x: 236, h: 108 },
                    { x: 256, h: 86 },
                    { x: 276, h: 54 },
                    { x: 296, h: 72 },
                    { x: 316, h: 96 },
                    { x: 336, h: 62 },
                    { x: 356, h: 40 },
                    { x: 376, h: 58 },
                    { x: 396, h: 48 },
                    { x: 416, h: 34 },
                    { x: 436, h: 22 },
                  ].map((bar) => (
                    <rect
                      key={bar.x}
                      x={bar.x}
                      y={75 - bar.h / 2}
                      width="6"
                      height={bar.h}
                      rx="3"
                      fill="url(#voicersWavePrimary)"
                      fillOpacity="0.28"
                    />
                  ))}
                </svg>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-surface-container p-3.5 border border-outline-variant/40 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <BookOpenText className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-md text-on-surface">
                        Letras organizadas
                      </span>
                      <span className="font-body text-label-sm text-on-surface-variant">
                        Estrofes e refrão em leitura confortável
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-surface-container p-3.5 border border-outline-variant/40 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                      <Headphones className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-md text-on-surface">
                        Prática direcionada
                      </span>
                      <span className="font-body text-label-sm text-on-surface-variant">
                        Faixa principal e guias vocais claras
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 lg:px-8 py-5 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-lg text-white flex items-center justify-center shrink-0"
            style={{
              backgroundImage:
                'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
            }}
          >
            <AudioLines className="h-4 w-auto" aria-hidden="true" />
          </div>
          <span className="font-body text-body-md text-on-surface-variant">
            Voicers · Plataforma de treinamento vocal
          </span>
        </div>
        <Link
          to="/login"
          className="font-label text-label-md text-primary hover:underline"
        >
          Acessar minha conta
        </Link>
      </footer>
    </div>
  );
}
