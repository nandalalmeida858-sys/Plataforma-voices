import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { DynamicPageBackground } from '../components/DynamicPageBackground';
import { SongArtwork } from '../components/SongArtwork';
import { ThemeSelector } from '../components/ThemeSelector';
import { VoicersLoader } from '../components/VoicersLoader';
import { useAuth } from '../contexts/AuthContext';
import { formatDuration, translateSupabaseError } from '../lib/formatters';
import { deleteSongWithAudio, fetchSongs } from '../lib/songsService';
import type { SongWithGuides } from '../types/database';

export function AdminSongsPage() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  const [songs, setSongs] = useState<SongWithGuides[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [songToDelete, setSongToDelete] = useState<SongWithGuides | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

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

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.artist_or_version?.toLowerCase().includes(q) ?? false)
    );
  }, [searchQuery, songs]);

  const handleConfirmDelete = async () => {
    if (!songToDelete) return;
    setDeleting(true);
    setFeedbackBanner(null);

    try {
      const { storageWarning } = await deleteSongWithAudio(songToDelete);
      setSongs((prev) => prev.filter((item) => item.id !== songToDelete.id));
      setFeedbackBanner(
        storageWarning
          ? { type: 'warning', text: storageWarning }
          : {
              type: 'success',
              text: `Música "${songToDelete.title}" removida com sucesso.`,
            }
      );
      setSongToDelete(null);
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        text: translateSupabaseError(
          err,
          'Não foi possível remover a música selecionada.'
        ),
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-surface text-on-surface">
      <DynamicPageBackground />

      {/* Cabeçalho protegido da Área Administrativa */}
      <header className="relative z-20 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/50 px-5 lg:px-8 py-4 sticky top-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-md"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
              }}
            >
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-surface">
                Voicers · Administração
              </span>
              <span className="font-label text-label-sm text-tertiary">
                Área protegida · {user?.email}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSelector compact />
            <Link
              to="/inicio"
              className="voicers-btn-secondary inline-flex items-center gap-1.5 min-h-10 px-3.5 py-2 rounded-xl text-on-surface font-label text-label-md"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Voltar ao site</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/40 font-label text-label-md"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-5 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface tracking-wide">
              Músicas cadastradas
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Cadastre letras, tons, áudio principal e guias vocais da equipe.
            </p>
          </div>

          <Link
            to="/admin/musicas/nova"
            className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl font-label text-label-lg shrink-0 whitespace-nowrap"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Cadastrar música</span>
          </Link>
        </section>

        {feedbackBanner && (
          <div
            role={feedbackBanner.type === 'error' ? 'alert' : 'status'}
            className={
              feedbackBanner.type === 'success'
                ? 'rounded-xl bg-success p-4 flex items-center gap-3 text-on-success'
                : feedbackBanner.type === 'warning'
                  ? 'rounded-xl bg-surface-container-high border border-warning/60 p-4 flex items-center gap-3 text-on-surface'
                  : 'rounded-xl bg-error-container p-4 flex items-center gap-3 text-on-error-container'
            }
          >
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="font-body text-body-md">{feedbackBanner.text}</span>
          </div>
        )}

        {songs.length > 0 && (
          <div className="bg-surface-container-low/95 rounded-2xl p-4 border border-outline-variant/60 vozes-card">
            <label className="voicers-search-wrap lg:max-w-lg">
              <span className="sr-only">Filtrar músicas cadastradas</span>
              <Search
                className="w-5 h-5 text-primary absolute left-2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar músicas cadastradas..."
                className="voicers-search-input"
              />
              <span className="voicers-search-underline" aria-hidden="true" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar filtro"
                  className="absolute right-1 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>
        )}

        {loading && (
          <section
            aria-busy="true"
            className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 vozes-card flex items-center"
          >
            <VoicersLoader
              label="Carregando músicas cadastradas..."
              subtitle="Buscando acervo administrativo."
            />
          </section>
        )}

        {!loading && error && (
          <section
            role="alert"
            className="bg-surface-container-low rounded-2xl p-6 border border-error/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 vozes-card"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-error shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-md text-on-surface">
                  Erro ao carregar catálogo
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

        {!loading && !error && songs.length === 0 && (
          <section className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/60 vozes-card flex flex-col items-center text-center gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Nenhuma música cadastrada ainda
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Comece cadastrando a primeira música, enviando o áudio principal e as guias vocais para sua equipe.
            </p>
            <Link
              to="/admin/musicas/nova"
              className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 rounded-xl font-label text-label-lg"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Cadastrar primeira música</span>
            </Link>
          </section>
        )}

        {!loading && !error && filteredSongs.length > 0 && (
          <section
            aria-label="Lista de músicas cadastradas"
            className="flex flex-col gap-3"
          >
            {filteredSongs.map((song) => {
              const durationLabel = formatDuration(song.duration_seconds);
              const metaParts: string[] = [];
              if (song.artist_or_version) metaParts.push(song.artist_or_version);
              if (song.original_key) metaParts.push(`Tom ${song.original_key}`);
              if (song.bpm) metaParts.push(`${song.bpm} BPM`);
              if (durationLabel) metaParts.push(durationLabel);

              const guides = song.song_guides ?? [];
              const guideNames = guides.map((g) => g.name).join(', ');

              return (
                <article
                  key={song.id}
                  className="bg-surface-container-low/95 rounded-2xl p-4 border border-outline-variant/60 hover:border-primary/50 vozes-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <SongArtwork size="sm" title={song.title} />
                    <div className="flex flex-col gap-1 min-w-0">
                      <h2 className="font-title text-title-md text-on-surface truncate">
                        {song.title}
                      </h2>
                      {metaParts.length > 0 && (
                        <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                          {metaParts.join(' · ')}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span
                          className={
                            song.main_audio_path
                              ? 'font-label text-label-sm px-2.5 py-0.5 rounded-md bg-success text-on-success'
                              : 'font-label text-label-sm px-2.5 py-0.5 rounded-md bg-warning text-on-warning'
                          }
                        >
                          {song.main_audio_path
                            ? 'Áudio principal ✓'
                            : 'Sem áudio principal'}
                        </span>
                        <span className="font-label text-label-sm text-on-surface-variant">
                          {guides.length === 0
                            ? 'Nenhuma guia'
                            : `${guides.length} ${
                                guides.length === 1 ? 'guia' : 'guias'
                              } (${guideNames})`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/admin/musicas/${song.id}`}
                      className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 flex-1 sm:flex-initial px-4 py-2 rounded-xl text-on-surface font-label text-label-md"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Editar</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSongToDelete(song)}
                      aria-label={`Remover ${song.title}`}
                      className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-surface-container text-error border border-outline-variant hover:border-error font-label text-label-md"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Modal de confirmação antes de remover */}
      {songToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
        >
          <div className="w-full max-w-md bg-surface-container rounded-2xl p-6 border border-outline-variant flex flex-col gap-5 animate-vozes-enter">
            <div className="flex flex-col gap-2">
              <h2
                id="delete-modal-title"
                className="font-headline text-headline-sm text-on-surface"
              >
                Excluir música?
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Você está prestes a excluir{' '}
                <strong className="text-on-surface">{songToDelete.title}</strong>,
                incluindo seu áudio principal e todas as guias vocais vinculadas. Esta ação não pode ser desfeita.
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setSongToDelete(null)}
                className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-xl bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-md"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-error-container text-on-error-container hover:opacity-90 font-label text-label-md disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Confirmar exclusão</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
