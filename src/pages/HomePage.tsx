import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Library,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SongArtwork } from '../components/SongArtwork';
import { useAuth } from '../contexts/AuthContext';
import { formatDuration, translateSupabaseError } from '../lib/formatters';
import { fetchSongs } from '../lib/songsService';
import { useVozesEntrance } from '../lib/useVozesMotion';
import type { SongWithGuides } from '../types/database';

export function HomePage() {
  const { user, profile } = useAuth();
  const [songs, setSongs] = useState<SongWithGuides[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  // Nunca usar o endereço de e-mail como nome de saudação
  const registeredName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    '';
  const firstName = registeredName ? registeredName.split(/\s+/)[0] : null;

  const loadSongs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSongs();
      setSongs(data);
    } catch (err) {
      setError(
        translateSupabaseError(err, 'Não foi possível carregar as músicas.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSongs();
  }, [loadSongs]);

  useVozesEntrance(mainRef, [loading]);

  const recentSongs = songs.slice(0, 6);
  const totalCount = songs.length;
  const countLabel =
    totalCount === 0
      ? 'Nenhuma música cadastrada'
      : totalCount === 1
        ? '1 música disponível'
        : `${totalCount} músicas disponíveis`;

  return (
    <AppShell activeNav="inicio">
      <main
        ref={mainRef}
        className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-5 lg:py-8 flex flex-col gap-7"
      >
        {/* Saudação pessoal sem expor e-mail */}
        <section data-motion="hero" className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            {firstName ? `Olá, ${firstName}` : 'Olá!'}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
            Escolha uma música na biblioteca para estudar sua guia vocal ou faça um aquecimento antes do ensaio.
          </p>
        </section>

        {/* Destaque principal com atmosfera visual sonora */}
        <section
          data-motion="hero"
          aria-labelledby="library-highlight-heading"
          className="relative overflow-hidden bg-surface-container-low rounded-xl p-6 lg:p-7 border border-primary/35 vozes-player-card flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          {/* Onda sonora decorativa discreta no fundo */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 120"
            fill="none"
            className="hidden sm:block absolute right-0 bottom-0 w-80 lg:w-96 h-24 opacity-20 pointer-events-none"
          >
            <path
              d="M0 78 C60 32, 120 112, 190 64 C260 18, 320 102, 400 54 C470 14, 540 88, 600 44"
              stroke="var(--vozes-primary)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M20 92 C90 48, 160 118, 240 72 C310 34, 380 108, 460 66 C520 34, 560 80, 600 60"
              stroke="var(--vozes-electric)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          <div className="relative z-10 flex flex-col gap-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-secondary-container text-on-secondary-container border border-primary/25 font-label text-label-md">
                <Library className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Acervo da equipe</span>
              </span>
              {!loading && !error && (
                <span className="font-mono text-label-md text-on-surface-variant tabular-nums">
                  {countLabel}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <h2
                id="library-highlight-heading"
                className="font-headline text-headline-md lg:text-headline-lg text-on-surface"
              >
                Biblioteca de músicas
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                Busque pelo título ou intérprete, alterne entre áudio principal e guias vocais, ajuste o tom sem mudar o andamento e acompanhe a letra.
              </p>
            </div>
          </div>

          <Link
            to="/musicas"
            className="relative z-10 inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container vozes-cta-glow transition-all shrink-0 whitespace-nowrap"
          >
            <Search className="w-5 h-5" aria-hidden="true" />
            <span>Explorar biblioteca</span>
          </Link>
        </section>

        {/* Atalhos rápidos */}
        <section aria-label="Atalhos rápidos" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            data-motion="item"
            to="/musicas"
            className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 hover:bg-surface-container hover:border-primary/50 vozes-card vozes-card-interactive flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/20 to-secondary-container text-primary border border-primary/25 flex items-center justify-center shrink-0">
                <Library className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-lg text-on-surface">
                  Músicas
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Buscar no acervo e praticar faixas
                </span>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
          </Link>

          <Link
            data-motion="item"
            to="/treinos"
            className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 hover:bg-surface-container hover:border-primary/50 vozes-card vozes-card-interactive flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-electric/20 to-secondary-container text-electric border border-electric/25 flex items-center justify-center shrink-0">
                <Mic className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-lg text-on-surface">
                  Treinos vocais
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  Afinação, ritmo e aquecimento guiado
                </span>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
          </Link>
        </section>

        {/* Estado Carregando */}
        {loading && (
          <section
            aria-busy="true"
            aria-label="Carregando músicas"
            className="bg-surface-container rounded-xl p-5 border border-outline-variant/50 flex items-center gap-4"
          >
            <Loader2
              className="w-7 h-7 text-primary animate-spin shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md text-on-surface">
                Carregando músicas...
              </span>
              <span className="font-body text-body-md text-on-surface-variant">
                Buscando o acervo atualizado.
              </span>
            </div>
          </section>
        )}

        {/* Estado Erro */}
        {!loading && error && (
          <section
            role="alert"
            className="bg-surface-container-low rounded-xl p-6 border border-error/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="w-6 h-6 text-error shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-md text-on-surface">
                  Não foi possível carregar as músicas
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadSongs()}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-md shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </section>
        )}

        {/* Estado Lista Vazia */}
        {!loading && !error && songs.length === 0 && (
          <section className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/50 flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
              <Library className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1 max-w-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Nenhuma música cadastrada
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Assim que a administração cadastrar as músicas e guias vocais, elas aparecerão aqui para você praticar.
              </p>
            </div>
            <Link
              to="/treinos"
              className="inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>Ir para treinos vocais</span>
            </Link>
          </section>
        )}

        {/* Músicas cadastradas recentemente */}
        {!loading && !error && recentSongs.length > 0 && (
          <section aria-labelledby="recent-songs-heading" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                id="recent-songs-heading"
                className="font-headline text-headline-sm text-on-surface"
              >
                Músicas recentes para praticar
              </h2>
              <Link
                to="/musicas"
                className="font-label text-label-md text-primary hover:underline whitespace-nowrap"
              >
                Ver todas ({totalCount})
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {recentSongs.map((song) => {
                const durationLabel = formatDuration(song.duration_seconds);
                const metaParts: string[] = [];
                if (song.artist_or_version) metaParts.push(song.artist_or_version);
                if (song.original_key) metaParts.push(`Tom: ${song.original_key}`);
                if (song.bpm) metaParts.push(`${song.bpm} BPM`);
                if (durationLabel) metaParts.push(durationLabel);

                return (
                  <article
                    data-motion="item"
                    key={song.id}
                    className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/50 hover:border-primary/45 vozes-card vozes-card-interactive flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <SongArtwork size="sm" title={song.title} />
                      <div className="flex flex-col gap-1 min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {song.title}
                        </h3>
                        {metaParts.length > 0 && (
                          <p className="font-body text-body-md text-on-surface-variant tabular-nums truncate">
                            {metaParts.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      to={`/musicas/${song.id}`}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-md transition-colors shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Praticar</span>
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}
