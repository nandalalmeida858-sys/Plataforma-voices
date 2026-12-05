import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  Headphones,
  Library,
  Mic,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SongArtwork } from '../components/SongArtwork';
import { VoicersLoader } from '../components/VoicersLoader';
import { useAuth } from '../contexts/AuthContext';
import { formatDuration, translateSupabaseError } from '../lib/formatters';
import { fetchSongs } from '../lib/songsService';
import type { SongWithGuides } from '../types/database';

interface BookToolCard {
  id: 'vozes' | 'tom' | 'ritmo';
  title: string;
  tagline: string;
  description: string;
  actionLabel: string;
  actionTo: string;
  coverGradient: string;
  icon: typeof Headphones;
}

const BOOK_TOOL_CARDS: BookToolCard[] = [
  {
    id: 'vozes',
    title: 'Divisão de Vozes',
    tagline: 'Soprano · Contralto · Tenor · Base',
    description:
      'Ouça e treine sua linha vocal (Soprano, Contralto, Tenor ou Base) com clareza para não se perder na harmonia.',
    actionLabel: 'Abrir músicas',
    actionTo: '/musicas',
    coverGradient: 'linear-gradient(145deg, #1D63FF 0%, #1449C7 55%, #0E318A 100%)',
    icon: Headphones,
  },
  {
    id: 'tom',
    title: 'Transposição de Tom',
    tagline: 'Ajuste em tempo real',
    description:
      'Suba ou desça o tom da música em tempo real, sem alterar o andamento, para encontrar o alcance ideal da sua voz.',
    actionLabel: 'Praticar no player',
    actionTo: '/musicas',
    coverGradient: 'linear-gradient(145deg, #FF5722 0%, #E64A19 55%, #FF9100 100%)',
    icon: SlidersHorizontal,
  },
  {
    id: 'ritmo',
    title: 'Treino de Ritmo',
    tagline: 'Pulso e precisão',
    description:
      'Pratique a precisão e o tempo da música com o metrônomo integrado direto no player.',
    actionLabel: 'Ir para treinos',
    actionTo: '/treinos',
    coverGradient: 'linear-gradient(145deg, #1D63FF 0%, #FF5722 60%, #FF9100 100%)',
    icon: Timer,
  },
];

const heroContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function HomePage() {
  const { user, profile } = useAuth();
  const [songs, setSongs] = useState<SongWithGuides[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openBookId, setOpenBookId] = useState<string | null>(null);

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

  const recentSongs = songs.slice(0, 6);
  const totalCount = songs.length;

  return (
    <AppShell activeNav="inicio">
      <main className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-6 lg:py-9 flex flex-col gap-8">
        {/* Hero com staggered text reveal */}
        <motion.section
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
          className="relative overflow-hidden rounded-2xl bg-surface-container-low/95 border border-outline-variant/70 p-6 sm:p-8 lg:p-10 vozes-player-card flex flex-col gap-5"
        >
          <motion.div
            variants={heroItemVariants}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span className="font-label text-label-md text-primary flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{firstName ? `Olá, ${firstName}` : 'Olá! Bem-vindo ao Voicers'}</span>
            </span>
            {!loading && !error && (
              <span className="font-mono text-label-md text-on-surface-variant tabular-nums">
                {totalCount === 1 ? '1 música no acervo' : `${totalCount} músicas no acervo`}
              </span>
            )}
          </motion.div>

          <motion.h1
            variants={heroItemVariants}
            className="font-display text-[2.1rem] leading-[2.45rem] sm:text-[2.65rem] sm:leading-[3rem] lg:text-[3.15rem] lg:leading-[3.45rem] tracking-wide text-on-surface max-w-3xl text-balance"
          >
            Sua voz no tom certo, com segurança e harmonia.
          </motion.h1>

          <motion.p
            variants={heroItemVariants}
            className="font-body text-body-lg text-on-surface-variant max-w-2xl text-pretty"
          >
            O Voicers nasceu para transformar o jeito que cantores ensaiam — seja na igreja, em grupos vocais ou nos estudos individuais.
          </motion.p>

          <motion.div
            variants={heroItemVariants}
            className="flex flex-wrap items-center gap-3.5 pt-1"
          >
            <Link
              to="/musicas"
              className="voicers-btn-primary inline-flex items-center justify-center gap-2.5 min-h-12 px-6 py-3 rounded-xl font-label text-label-lg whitespace-nowrap"
            >
              <Library className="w-5 h-5" aria-hidden="true" />
              <span>Explorar biblioteca</span>
            </Link>

            <Link
              to="/treinos"
              className="voicers-btn-secondary inline-flex items-center justify-center gap-2.5 min-h-12 px-6 py-3 rounded-xl text-on-surface font-label text-label-lg whitespace-nowrap"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>Treinos vocais</span>
            </Link>
          </motion.div>
        </motion.section>

        {/* Seção de Ferramentas com 3 Cards 3D estilo "livro que abre" (.voicers-book) */}
        <section aria-labelledby="tools-books-heading" className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2
                id="tools-books-heading"
                className="font-headline text-headline-md lg:text-headline-lg text-on-surface tracking-wide"
              >
                Ferramentas de ensaio
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Passe o cursor ou toque em cada livro para abrir os detalhes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto w-full">
            {BOOK_TOOL_CARDS.map((card) => {
              const Icon = card.icon;
              const isOpen = openBookId === card.id;
              return (
                <div
                  key={card.id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  aria-label={`${card.title}: ${card.description}`}
                  data-open={isOpen ? 'true' : 'false'}
                  onClick={() =>
                    setOpenBookId((prev) => (prev === card.id ? null : card.id))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setOpenBookId((prev) =>
                        prev === card.id ? null : card.id
                      );
                    }
                  }}
                  className="voicers-book h-[260px] focus:outline-none"
                >
                  {/* Página interna revelada ao abrir o livro */}
                  <div className="voicers-book-inner h-[260px]">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-primary">
                        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <h3 className="font-headline text-headline-sm text-on-surface tracking-wide">
                          {card.title}
                        </h3>
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant text-pretty">
                        {card.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
                      <Link
                        to={card.actionTo}
                        onClick={(e) => e.stopPropagation()}
                        className="voicers-btn-secondary inline-flex items-center gap-2 min-h-10 px-4 py-1.5 rounded-lg text-on-surface font-label text-label-md"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>{card.actionLabel}</span>
                      </Link>
                    </div>
                  </div>

                  {/* Capa 3D que rotaciona suavemente em rotateY(-65deg) */}
                  <div
                    className="voicers-book-cover transition-transform duration-700 ease-out"
                    style={{ backgroundImage: card.coverGradient }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
                        <Icon className="w-6 h-6 text-white" aria-hidden="true" />
                      </div>
                      <BookOpen className="w-5 h-5 text-white/75" aria-hidden="true" />
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm uppercase tracking-wider text-white/80">
                        {card.tagline}
                      </span>
                      <h3 className="font-display text-headline-md text-white tracking-wide">
                        {card.title}
                      </h3>
                      <span className="font-label text-label-sm text-white/85 mt-1">
                        Toque ou passe o mouse para abrir →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bloco de Propósito em contraste alternado ("De onde surgiu essa ideia") */}
        <section
          aria-labelledby="purpose-heading"
          className="rounded-2xl bg-inverse-surface text-inverse-on-surface p-6 sm:p-8 border border-outline-variant/40 vozes-card flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="font-label text-label-md uppercase tracking-widest text-[#FF9100]">
              De onde surgiu essa ideia
            </span>
            <h2
              id="purpose-heading"
              className="font-display text-headline-md lg:text-headline-lg tracking-wide"
            >
              Feito por quem vive a realidade dos ensaios.
            </h2>
            <p className="font-body text-body-lg opacity-90 text-pretty">
              O Voicers surgiu de uma necessidade real: a falta de ferramentas simples e acessíveis para apoiar cantores iniciantes e equipes de louvor que têm pouco tempo e poucos recursos instrumentais para ensaiar. Aqui, cada cantor ganha autonomia para chegar preparado e cantar com confiança.
            </p>
          </div>

          <Link
            to="/musicas"
            className="voicers-btn-primary inline-flex items-center justify-center gap-2.5 min-h-12 px-6 py-3 rounded-xl font-label text-label-lg shrink-0 whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>Começar a ensaiar</span>
          </Link>
        </section>

        {/* Estado Carregando */}
        {loading && (
          <section
            aria-busy="true"
            aria-label="Carregando músicas"
            className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 vozes-card flex items-center"
          >
            <VoicersLoader
              label="Carregando músicas..."
              subtitle="Buscando o acervo atualizado."
            />
          </section>
        )}

        {/* Estado Erro */}
        {!loading && error && (
          <section
            role="alert"
            className="bg-surface-container-low rounded-2xl p-6 border border-error/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 vozes-card"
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
              className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-lg text-on-surface font-label text-label-md shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </section>
        )}

        {/* Estado Lista Vazia */}
        {!loading && !error && songs.length === 0 && (
          <section className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/60 vozes-card flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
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
              className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl font-label text-label-lg"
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
                className="font-headline text-headline-sm lg:text-headline-md text-on-surface tracking-wide"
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recentSongs.map((song) => {
                const durationLabel = formatDuration(song.duration_seconds);
                const metaParts: string[] = [];
                if (song.artist_or_version) metaParts.push(song.artist_or_version);
                if (song.original_key) metaParts.push(`Tom: ${song.original_key}`);
                if (song.bpm) metaParts.push(`${song.bpm} BPM`);
                if (durationLabel) metaParts.push(durationLabel);

                return (
                  <article
                    key={song.id}
                    className="bg-surface-container-low/95 rounded-2xl p-4 border border-outline-variant/60 hover:border-primary/50 vozes-card vozes-card-interactive flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                      className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-on-surface font-label text-label-md shrink-0 whitespace-nowrap"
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
