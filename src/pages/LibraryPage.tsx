import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Library,
  Play,
  RefreshCw,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SongArtwork } from '../components/SongArtwork';
import { VoicersLoader } from '../components/VoicersLoader';
import { formatDuration, translateSupabaseError } from '../lib/formatters';
import { fetchSongs } from '../lib/songsService';
import type { SongWithGuides } from '../types/database';

type FilterMode = 'all' | 'with_guides' | 'with_audio';

export function LibraryPage() {
  const [songs, setSongs] = useState<SongWithGuides[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const loadSongs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSongs();
      setSongs(data);
    } catch (err) {
      setError(
        translateSupabaseError(err, 'Não foi possível carregar a biblioteca.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSongs();
  }, [loadSongs]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return songs.filter((song) => {
      const matchesText =
        !q ||
        song.title.toLowerCase().includes(q) ||
        (song.artist_or_version?.toLowerCase().includes(q) ?? false);

      const guides = song.song_guides ?? [];
      const matchesFilter =
        filterMode === 'all' ||
        (filterMode === 'with_guides' && guides.length > 0) ||
        (filterMode === 'with_audio' &&
          (Boolean(song.main_audio_path) || guides.length > 0));

      return matchesText && matchesFilter;
    });
  }, [filterMode, searchQuery, songs]);

  const resetFilters = () => {
    setSearchQuery('');
    setFilterMode('all');
  };

  return (
    <AppShell activeNav="musicas">
      <main className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <section className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface tracking-wide">
            Biblioteca de músicas
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
            Encontre louvores, ouça o áudio principal ou as guias vocais e acompanhe a letra.
          </p>
        </section>

        {/* Barra de busca minimalista com linha inferior animada + filtros */}
        <div className="bg-surface-container-low/95 rounded-2xl p-4 sm:p-5 border border-outline-variant/60 vozes-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <label className="voicers-search-wrap lg:max-w-lg">
            <span className="sr-only">Buscar música por título ou intérprete</span>
            <Search
              className="w-5 h-5 text-primary absolute left-2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, intérprete ou versão..."
              className="voicers-search-input"
            />
            <span className="voicers-search-underline" aria-hidden="true" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="absolute right-1 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </label>

          {/* Filtros reais com .voicers-pill-btn */}
          {!loading && !error && songs.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-2.5"
              role="group"
              aria-label="Filtrar músicas"
            >
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'with_guides', label: 'Com guias vocais' },
                  { id: 'with_audio', label: 'Com áudio' },
                ] as const
              ).map((tab) => {
                const active = filterMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    data-active={active ? 'true' : 'false'}
                    onClick={() => setFilterMode(tab.id)}
                    className="voicers-pill-btn inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2 bg-surface-container text-on-surface border border-outline-variant/70 font-label text-label-md whitespace-nowrap"
                  >
                    {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Estado: Carregando */}
        {loading && (
          <section
            aria-busy="true"
            className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 vozes-card flex items-center"
          >
            <VoicersLoader
              label="Carregando músicas..."
              subtitle="Atualizando o acervo da equipe."
            />
          </section>
        )}

        {/* Estado: Erro */}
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
                  Erro ao carregar a biblioteca
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadSongs()}
              className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-on-surface font-label text-label-md shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </section>
        )}

        {/* Estado: Biblioteca vazia */}
        {!loading && !error && songs.length === 0 && (
          <section className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/60 vozes-card flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
              <Library className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1 max-w-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Biblioteca vazia
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Ainda não há músicas cadastradas pela administração. Assim que forem enviadas, elas aparecerão aqui para você ensaiar.
              </p>
            </div>
          </section>
        )}

        {/* Estado: Busca sem resultados */}
        {!loading && !error && songs.length > 0 && filteredSongs.length === 0 && (
          <section className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/60 vozes-card flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
              <SearchX className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1 max-w-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Nenhuma música encontrada
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Não encontramos louvores com esses critérios. Verifique a grafia ou limpe os filtros para ver todo o acervo.
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl font-label text-label-lg"
            >
              <span>Limpar busca e filtros</span>
            </button>
          </section>
        )}

        {/* Grid de resultados */}
        {!loading && !error && filteredSongs.length > 0 && (
          <section
            aria-label="Resultados de músicas"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            {filteredSongs.map((song) => {
              const durationLabel = formatDuration(song.duration_seconds);
              const guideCount = (song.song_guides ?? []).length;

              return (
                <article
                  key={song.id}
                  className="bg-surface-container-low/95 rounded-2xl p-4.5 border border-outline-variant/60 hover:border-primary/50 vozes-card vozes-card-interactive flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <SongArtwork size="md" title={song.title} />
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <h2 className="font-title text-title-lg text-on-surface truncate">
                        {song.title}
                      </h2>
                      {song.artist_or_version && (
                        <p className="font-body text-body-md text-on-surface-variant truncate">
                          {song.artist_or_version}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 font-label text-label-sm text-on-surface-variant tabular-nums">
                        {song.original_key && (
                          <span className="font-mono text-on-surface">
                            Tom {song.original_key}
                          </span>
                        )}
                        {song.bpm && (
                          <span className="font-mono">
                            {song.bpm} BPM
                          </span>
                        )}
                        {durationLabel && (
                          <span className="font-mono">{durationLabel}</span>
                        )}
                      </div>
                      {guideCount > 0 && (
                        <span className="font-label text-label-sm text-primary pt-0.5">
                          {guideCount === 1
                            ? '1 guia vocal cadastrada'
                            : `${guideCount} guias vocais cadastradas`}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to={`/musicas/${song.id}`}
                    className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 w-full px-4 py-2.5 rounded-xl text-on-surface font-label text-label-lg"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Abrir música</span>
                  </Link>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </AppShell>
  );
}
