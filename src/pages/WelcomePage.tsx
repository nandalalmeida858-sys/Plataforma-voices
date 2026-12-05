import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AudioLines,
  BookOpenText,
  Headphones,
  LogIn,
  Mic,
  Music2,
  SlidersHorizontal,
} from 'lucide-react';
import { ThemeSelector } from '../components/ThemeSelector';
import { useAuth } from '../contexts/AuthContext';
import { useVozesEntrance } from '../lib/useVozesMotion';

export function WelcomePage() {
  const { session, isConfigured, loading } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useVozesEntrance(containerRef, []);

  useEffect(() => {
    if (!loading && isConfigured && session) {
      navigate('/inicio', { replace: true });
    }
  }, [isConfigured, loading, navigate, session]);

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-surface vozes-ambient-canvas text-on-surface flex flex-col justify-between"
    >
      {/* Barra superior pública */}
      <header className="w-full max-w-6xl mx-auto px-5 lg:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-secondary-container text-primary flex items-center justify-center border border-primary/25 shadow-sm">
            <AudioLines className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-headline-sm text-on-surface">
            Vozes
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeSelector compact />
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-md transition-colors whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Entrar</span>
          </Link>
        </div>
      </header>

      {/* Conteúdo principal de boas-vindas */}
      <main className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-8 lg:py-12 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Texto e chamada principal */}
          <section className="lg:col-span-6 flex flex-col gap-6">
            <div data-motion="hero" className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-md bg-secondary-container/80 text-on-secondary-container border border-primary/20 font-label text-label-md">
                <Music2 className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Apoio vocal para equipes de louvor</span>
              </span>

              <h1 className="font-display text-[2rem] leading-[2.45rem] lg:text-[3rem] lg:leading-[3.45rem] tracking-tight text-on-surface text-balance">
                Estude cada voz no seu ritmo, com clareza e confiança.
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant max-w-xl text-pretty">
                O Vozes reúne as músicas da sua igreja em um espaço focado para ensaio: ouça o áudio principal e as guias vocais, acompanhe a letra e ajuste o tom sem perder o andamento.
              </p>
            </div>

            <div data-motion="hero" className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2.5 min-h-12 px-7 py-3.5 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg vozes-cta-glow transition-all whitespace-nowrap"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>Entrar na plataforma</span>
              </Link>
              <span className="font-body text-body-md text-on-surface-variant">
                Acesso liberado pela coordenação da equipe.
              </span>
            </div>

            {/* Pilares objetivos */}
            <div
              data-motion="hero"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2"
            >
              <div className="bg-surface-container-low/90 rounded-lg p-3.5 border border-outline-variant/50 flex flex-col gap-1.5">
                <Headphones className="w-4 h-4 text-primary" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Guias vocais
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Alterne entre áudio principal e guias da equipe.
                </span>
              </div>

              <div className="bg-surface-container-low/90 rounded-lg p-3.5 border border-outline-variant/50 flex flex-col gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-electric" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Tom e pulso
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Transposição real e metrônomo no ensaio.
                </span>
              </div>

              <div className="bg-surface-container-low/90 rounded-lg p-3.5 border border-outline-variant/50 flex flex-col gap-1.5">
                <Mic className="w-4 h-4 text-tertiary" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Treinos vocais
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Percepção de notas, ritmo e aquecimento.
                </span>
              </div>
            </div>
          </section>

          {/* Composição visual sonora abstrata */}
          <section
            data-motion="hero"
            aria-label="Composição visual de ensaio vocal"
            className="lg:col-span-6"
          >
            <div className="relative rounded-xl bg-surface-container-low border border-primary/30 p-5 sm:p-7 vozes-player-card overflow-hidden">
              {/* Espectro sonoro SVG */}
              <div
                aria-hidden="true"
                className="rounded-lg bg-surface-container-lowest/90 border border-outline-variant/40 p-5 flex flex-col gap-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-md bg-gradient-to-br from-primary/25 via-secondary-container to-electric/20 border border-primary/30 flex items-center justify-center text-primary">
                      <AudioLines className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-on-surface">
                        Estúdio de ensaio
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Letra · Faixas · Tom · Metrônomo
                      </span>
                    </div>
                  </div>

                  <span className="font-mono text-label-sm px-2.5 py-1 rounded-md bg-secondary-container text-on-secondary-container border border-primary/20">
                    −1,5 a +1,5 tom
                  </span>
                </div>

                {/* Ondas acústicas estilizadas */}
                <svg
                  viewBox="0 0 480 150"
                  className="w-full h-36 sm:h-40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="vozesWavePrimary" x1="0" y1="0" x2="480" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="var(--vozes-primary)" stopOpacity="0.85" />
                      <stop offset="55%" stopColor="var(--vozes-lilac)" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="var(--vozes-electric)" stopOpacity="0.85" />
                    </linearGradient>
                    <linearGradient id="vozesWaveSoft" x1="0" y1="0" x2="480" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="var(--vozes-electric)" stopOpacity="0.35" />
                      <stop offset="50%" stopColor="var(--vozes-primary)" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="var(--vozes-tertiary)" stopOpacity="0.35" />
                    </linearGradient>
                  </defs>

                  {/* Linhas de grade sutis */}
                  <line x1="0" y1="75" x2="480" y2="75" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
                  <line x1="0" y1="38" x2="480" y2="38" stroke="currentColor" strokeOpacity="0.06" />
                  <line x1="0" y1="112" x2="480" y2="112" stroke="currentColor" strokeOpacity="0.06" />

                  {/* Onda de fundo */}
                  <path
                    d="M0 78 C40 42, 72 118, 114 75 C154 34, 196 122, 240 72 C282 26, 326 126, 368 74 C408 32, 444 106, 480 72"
                    stroke="url(#vozesWaveSoft)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Onda principal */}
                  <path
                    d="M0 75 C32 75, 48 30, 82 30 C116 30, 128 122, 164 122 C200 122, 212 18, 248 18 C284 18, 298 128, 332 128 C366 128, 384 42, 418 42 C446 42, 460 75, 480 75"
                    stroke="url(#vozesWavePrimary)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Barras rítmicas de espectro */}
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
                      fill="url(#vozesWavePrimary)"
                      fillOpacity="0.28"
                    />
                  ))}
                </svg>

                {/* Cartões visuais de recursos dentro da composição */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-md bg-surface-container p-3.5 border border-outline-variant/40 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-primary/15 text-primary flex items-center justify-center shrink-0">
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

                  <div className="rounded-md bg-surface-container p-3.5 border border-outline-variant/40 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-electric/15 text-electric flex items-center justify-center shrink-0">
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
          </section>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-5 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
        <span className="font-body text-body-md text-on-surface-variant">
          Vozes · Apoio vocal para equipes de louvor
        </span>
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
