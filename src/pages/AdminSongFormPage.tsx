import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useAuth } from '../contexts/AuthContext';
import {
  createSongWithGuides,
  deleteStoragePaths,
  fetchSongById,
  type GuideInput,
  updateSongWithGuides,
  uploadAudioWithProgress,
} from '../services/songsService';
import {
  formatDuration,
  parseDurationInput,
  readAudioFileDuration,
  validateAudioFile,
} from '../utils/formatters';

interface GuideDraft {
  localKey: string;
  id?: string;
  name: string;
  audio_path: string;
  audio_filename: string | null;
  uploading: boolean;
  progress: number;
  error: string | null;
}

const DEFAULT_GUIDE_SUGGESTIONS = ['Ministro', 'Voz 1', 'Voz 2', 'Voz 3'];

export function AdminSongFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Metadados da música
  const [title, setTitle] = useState('');
  const [interpreter, setInterpreter] = useState('');
  const [originalKey, setOriginalKey] = useState('');
  const [bpmInput, setBpmInput] = useState('');
  const [durationInput, setDurationInput] = useState('');
  const [lyrics, setLyrics] = useState('');

  // Áudio principal
  const [mainAudioPath, setMainAudioPath] = useState<string | null>(null);
  const [mainAudioFilename, setMainAudioFilename] = useState<string | null>(null);
  const [mainUploading, setMainUploading] = useState(false);
  const [mainProgress, setMainProgress] = useState(0);
  const [mainUploadError, setMainUploadError] = useState<string | null>(null);

  // Guias vocais
  const [guides, setGuides] = useState<GuideDraft[]>([]);
  const [deletedGuideIds, setDeletedGuideIds] = useState<string[]>([]);

  // Rastreamento para limpeza segura do Storage após salvar
  const [pathsToCleanupOnSave, setPathsToCleanupOnSave] = useState<string[]>([]);
  const initialPathsRef = useRef<Set<string>>(new Set());

  // Estado de salvamento
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const mainFileInputRef = useRef<HTMLInputElement | null>(null);
  const guideFileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});

  const loadExistingSong = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const song = await fetchSongById(id);
      if (!song) {
        setLoadError('Música não encontrada.');
        setLoading(false);
        return;
      }

      setTitle(song.title);
      setInterpreter(song.interpreter ?? '');
      setOriginalKey(song.original_key ?? '');
      setBpmInput(song.bpm ? String(song.bpm) : '');
      setDurationInput(formatDuration(song.duration_seconds) ?? '');
      setLyrics(song.lyrics ?? '');
      setMainAudioPath(song.main_audio_path);
      setMainAudioFilename(song.main_audio_filename);

      const initialSet = new Set<string>();
      if (song.main_audio_path) initialSet.add(song.main_audio_path);

      const loadedGuides: GuideDraft[] = (song.song_guides ?? []).map((g) => {
        initialSet.add(g.audio_path);
        return {
          localKey: g.id,
          id: g.id,
          name: g.name,
          audio_path: g.audio_path,
          audio_filename: g.audio_filename,
          uploading: false,
          progress: 100,
          error: null,
        };
      });

      initialPathsRef.current = initialSet;
      setGuides(loadedGuides);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar os dados da música.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const navState = location.state as { createdSuccess?: boolean } | null;
    if (navState?.createdSuccess) {
      setSaveSuccess('Música cadastrada com sucesso!');
    }
    if (isEditing) {
      void loadExistingSong();
    }
  }, [isEditing, loadExistingSong, location.state]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const queuePathCleanup = (oldPath: string | null) => {
    if (!oldPath) return;
    if (initialPathsRef.current.has(oldPath)) {
      setPathsToCleanupOnSave((prev) => (prev.includes(oldPath) ? prev : [...prev, oldPath]));
    } else {
      // Arquivo recém-enviado nesta sessão e substituído antes de salvar: já pode ser limpo com segurança
      void deleteStoragePaths([oldPath]);
    }
  };

  const handleMainAudioSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMainUploadError(null);
    setSaveSuccess(null);

    const validationError = validateAudioFile(file);
    if (validationError) {
      setMainUploadError(validationError);
      return;
    }

    // Se a duração não foi preenchida ainda, detecta automaticamente pelo arquivo
    if (!durationInput.trim()) {
      const detectedDuration = await readAudioFileDuration(file);
      if (detectedDuration && detectedDuration > 0) {
        const formatted = formatDuration(detectedDuration);
        if (formatted) setDurationInput(formatted);
      }
    }

    setMainUploading(true);
    setMainProgress(0);

    try {
      const result = await uploadAudioWithProgress(file, 'principal', (pct) => {
        setMainProgress(pct);
      });
      const previousPath = mainAudioPath;
      setMainAudioPath(result.path);
      setMainAudioFilename(result.filename);
      if (previousPath && previousPath !== result.path) {
        queuePathCleanup(previousPath);
      }
    } catch (err) {
      setMainUploadError(err instanceof Error ? err.message : 'Falha ao enviar o áudio principal.');
    } finally {
      setMainUploading(false);
    }
  };

  const handleRemoveMainAudio = () => {
    if (!mainAudioPath) return;
    queuePathCleanup(mainAudioPath);
    setMainAudioPath(null);
    setMainAudioFilename(null);
    setMainProgress(0);
    setMainUploadError(null);
  };

  const handleAddGuide = () => {
    const nextSuggestion =
      DEFAULT_GUIDE_SUGGESTIONS[guides.length] ?? `Guia ${guides.length + 1}`;
    const localKey = `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setGuides((prev) => [
      ...prev,
      {
        localKey,
        name: nextSuggestion,
        audio_path: '',
        audio_filename: null,
        uploading: false,
        progress: 0,
        error: null,
      },
    ]);
  };

  const handleGuideNameChange = (localKey: string, nextName: string) => {
    setGuides((prev) =>
      prev.map((g) => (g.localKey === localKey ? { ...g, name: nextName } : g))
    );
  };

  const handleGuideFileSelected = async (localKey: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSaveSuccess(null);
    const validationError = validateAudioFile(file);
    if (validationError) {
      setGuides((prev) =>
        prev.map((g) => (g.localKey === localKey ? { ...g, error: validationError } : g))
      );
      return;
    }

    setGuides((prev) =>
      prev.map((g) =>
        g.localKey === localKey ? { ...g, uploading: true, progress: 0, error: null } : g
      )
    );

    try {
      const result = await uploadAudioWithProgress(file, 'guias', (pct) => {
        setGuides((prev) =>
          prev.map((g) => (g.localKey === localKey ? { ...g, progress: pct } : g))
        );
      });

      setGuides((prev) =>
        prev.map((g) => {
          if (g.localKey !== localKey) return g;
          if (g.audio_path && g.audio_path !== result.path) {
            queuePathCleanup(g.audio_path);
          }
          return {
            ...g,
            audio_path: result.path,
            audio_filename: result.filename,
            uploading: false,
            progress: 100,
            error: null,
          };
        })
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha ao enviar o áudio da guia.';
      setGuides((prev) =>
        prev.map((g) =>
          g.localKey === localKey ? { ...g, uploading: false, error: message } : g
        )
      );
    }
  };

  const handleRemoveGuide = (guide: GuideDraft) => {
    if (guide.uploading) return;
    if (guide.id) {
      setDeletedGuideIds((prev) => (prev.includes(guide.id!) ? prev : [...prev, guide.id!]));
    }
    if (guide.audio_path) {
      queuePathCleanup(guide.audio_path);
    }
    setGuides((prev) => prev.filter((g) => g.localKey !== guide.localKey));
  };

  const anyUploadInProgress = mainUploading || guides.some((g) => g.uploading);

  const handleSave = async (e?: FormEvent) => {
    e?.preventDefault();
    if (saving) return;

    setSaveError(null);
    setSaveSuccess(null);

    if (anyUploadInProgress) {
      setSaveError('Aguarde a conclusão do envio dos arquivos de áudio antes de salvar.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setSaveError('Informe o título da música.');
      return;
    }

    let parsedBpm: number | null = null;
    if (bpmInput.trim()) {
      const num = Number(bpmInput.trim());
      if (!Number.isInteger(num) || num < 30 || num > 260) {
        setSaveError('O BPM deve ser um número inteiro entre 30 e 260.');
        return;
      }
      parsedBpm = num;
    }

    const durationParsed = parseDurationInput(durationInput);
    if (!durationParsed.valid) {
      setSaveError(durationParsed.error ?? 'Duração inválida.');
      return;
    }

    for (const g of guides) {
      if (!g.audio_path) {
        setSaveError(
          `A guia "${g.name.trim() || 'sem nome'}" ainda não possui um arquivo de áudio enviado. Envie o arquivo ou remova essa guia.`
        );
        return;
      }
      if (!g.name.trim()) {
        setSaveError('Todas as guias vocais precisam ter um nome (por exemplo, Ministro ou Voz 1).');
        return;
      }
    }

    if (!user) {
      setSaveError('Sessão expirada. Entre novamente para salvar.');
      return;
    }

    const payload = {
      title: trimmedTitle,
      interpreter: interpreter.trim() || null,
      original_key: originalKey.trim() || null,
      bpm: parsedBpm,
      duration_seconds: durationParsed.seconds,
      lyrics: lyrics.trim() || null,
      main_audio_path: mainAudioPath,
      main_audio_filename: mainAudioFilename,
    };

    const guideInputs: GuideInput[] = guides.map((g, idx) => ({
      id: g.id,
      name: g.name.trim(),
      audio_path: g.audio_path,
      audio_filename: g.audio_filename,
      sort_order: idx,
    }));

    setSaving(true);
    try {
      if (isEditing && id) {
        const updated = await updateSongWithGuides(id, payload, guideInputs, deletedGuideIds);
        await deleteStoragePaths(pathsToCleanupOnSave);
        setPathsToCleanupOnSave([]);
        setDeletedGuideIds([]);

        const updatedInitial = new Set<string>();
        if (updated.main_audio_path) updatedInitial.add(updated.main_audio_path);
        for (const g of updated.song_guides ?? []) {
          updatedInitial.add(g.audio_path);
        }
        initialPathsRef.current = updatedInitial;

        setGuides(
          (updated.song_guides ?? []).map((g) => ({
            localKey: g.id,
            id: g.id,
            name: g.name,
            audio_path: g.audio_path,
            audio_filename: g.audio_filename,
            uploading: false,
            progress: 100,
            error: null,
          }))
        );
        setSaveSuccess('Alterações salvas com sucesso!');
      } else {
        const created = await createSongWithGuides(payload, guideInputs, user.id);
        await deleteStoragePaths(pathsToCleanupOnSave);
        setPathsToCleanupOnSave([]);
        navigate(`/admin/musicas/${created.id}`, {
          replace: true,
          state: { createdSuccess: true },
        });
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Não foi possível salvar a música.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Cabeçalho protegido da Área Administrativa */}
      <header className="bg-surface-container-lowest border-b border-outline-variant/40 px-5 lg:px-8 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 min-h-11 px-3.5 py-2 rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="arrow_back" className="text-xl" />
              <span>Músicas cadastradas</span>
            </Link>
            <span className="hidden sm:inline-flex font-label text-label-sm px-3 py-1 rounded-full bg-surface-container text-tertiary border border-outline-variant/40">
              Área Administrativa
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving || loading || anyUploadInProgress}
              onClick={() => void handleSave()}
              className="hidden sm:inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Icon name="progress_activity" className="text-xl animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Icon name="save" className="text-xl" />
                  <span>{isEditing ? 'Salvar alterações' : 'Cadastrar música'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="logout" className="text-lg" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 animate-surface-enter">
        <section className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-md lg:text-headline-lg text-on-surface">
            {isEditing ? (title.trim() ? `${title} — Edição e arquivos` : 'Editar música e guias') : 'Cadastrar nova música'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Envie apenas arquivos de áudio autorizados pela igreja (MP3, WAV, M4A, AAC ou OGG — máximo de 25 MB por arquivo).
          </p>
        </section>

        {loading && (
          <div className="bg-surface-container rounded-lg p-6 border border-outline-variant/40 flex items-center gap-4" aria-busy="true">
            <Icon name="progress_activity" className="text-3xl text-primary animate-spin shrink-0" />
            <span className="font-title text-title-md text-on-surface">Carregando dados da música...</span>
          </div>
        )}

        {!loading && loadError && (
          <div className="bg-error-container/80 rounded-lg p-5 border border-error/40 flex flex-col items-start gap-3 text-on-error-container" role="alert">
            <p className="font-body text-body-md">{loadError}</p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-md bg-surface-container-highest text-on-surface font-label text-label-md"
            >
              Voltar à lista
            </Link>
          </div>
        )}

        {!loading && !loadError && (
          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-6" noValidate>
            {saveError && (
              <div className="rounded-md bg-error-container border border-error/40 p-4 flex items-start gap-3 text-on-error-container" role="alert">
                <Icon name="error" className="text-xl shrink-0 mt-0.5" />
                <p className="font-body text-body-md">{saveError}</p>
              </div>
            )}

            {saveSuccess && (
              <div className="rounded-md bg-success p-4 flex items-center gap-3 text-on-success" role="status">
                <Icon name="check_circle" className="text-2xl shrink-0" />
                <span className="font-title text-title-md">{saveSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Coluna Esquerda: Informações da música */}
              <section
                aria-labelledby="song-info-heading"
                className="lg:col-span-6 bg-surface-container-low rounded-lg p-5 lg:p-6 border border-outline-variant/40 flex flex-col gap-4"
              >
                <h2 id="song-info-heading" className="font-title text-title-lg text-on-surface">
                  Informações da música
                </h2>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Título da música <span className="text-primary">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Bondade de Deus"
                    className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">Intérprete ou versão (opcional)</span>
                  <input
                    type="text"
                    value={interpreter}
                    onChange={(e) => setInterpreter(e.target.value)}
                    placeholder="Ex.: Isaías Saad · Versão Oficial"
                    className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">Tom original</span>
                    <input
                      type="text"
                      value={originalKey}
                      onChange={(e) => setOriginalKey(e.target.value)}
                      placeholder="Ex.: G"
                      className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">BPM</span>
                    <input
                      type="number"
                      min={30}
                      max={260}
                      value={bpmInput}
                      onChange={(e) => setBpmInput(e.target.value)}
                      placeholder="Ex.: 72"
                      className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-mono text-body-lg tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">Duração (opcional)</span>
                    <input
                      type="text"
                      value={durationInput}
                      onChange={(e) => setDurationInput(e.target.value)}
                      placeholder="mm:ss"
                      className="w-full min-h-12 px-4 py-3 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-mono text-body-lg tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">Letra</span>
                  <span className="font-body text-body-md text-on-surface-variant">
                    Dica: use <code className="font-mono text-label-md text-primary">[Estrofe 1]</code>,{' '}
                    <code className="font-mono text-label-md text-tertiary">[Refrão]</code> ou{' '}
                    <code className="font-mono text-label-md text-primary">[Ponte]</code> em linhas separadas para destacar as partes.
                  </span>
                  <textarea
                    rows={10}
                    value={lyrics}
                    onChange={(e) => setLyrics(e.target.value)}
                    placeholder={`[Estrofe 1]\nEscreva os versos aqui...\n\n[Refrão]\nEscreva o refrão aqui...`}
                    className="w-full p-4 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md leading-relaxed focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </section>

              {/* Coluna Direita: Áudio principal e guias vocais */}
              <section
                aria-labelledby="audio-uploads-heading"
                className="lg:col-span-6 bg-surface-container-low rounded-lg p-5 lg:p-6 border border-outline-variant/40 flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <h2 id="audio-uploads-heading" className="font-title text-title-lg text-on-surface">
                      Áudio principal e guias vocais
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Envie a faixa principal e quantas guias vocais quiser com nomes livres.
                    </p>
                  </div>
                </div>

                {/* Card Áudio Principal */}
                <div className="bg-surface-container rounded-md p-4 border border-outline-variant/50 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface">
                        Áudio principal (Ouvir todas)
                      </span>
                      <span className="font-body text-body-md text-on-surface-variant truncate">
                        {mainAudioFilename ?? 'Nenhum arquivo enviado'}
                      </span>
                    </div>
                    {mainAudioPath && !mainUploading && (
                      <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-success text-on-success shrink-0">
                        Enviado ✓
                      </span>
                    )}
                  </div>

                  {mainUploading && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-body text-body-md text-on-surface">
                          Enviando áudio principal...
                        </span>
                        <span className="font-mono text-mono-md text-primary tabular-nums">
                          {mainProgress}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-state-change"
                          style={{ width: `${mainProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {mainUploadError && (
                    <div className="rounded-md bg-error-container p-3 flex items-start gap-2.5 text-on-error-container" role="alert">
                      <Icon name="error" className="text-xl shrink-0" />
                      <p className="font-body text-body-md">{mainUploadError}</p>
                    </div>
                  )}

                  <input
                    ref={mainFileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                    onChange={(e) => void handleMainAudioSelected(e)}
                    className="sr-only"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={mainUploading}
                      onClick={() => mainFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-md transition-colors duration-state-change disabled:opacity-50"
                    >
                      <Icon name={mainAudioPath ? 'swap_horiz' : 'upload_file'} className="text-lg" />
                      <span>{mainAudioPath ? 'Substituir arquivo' : 'Enviar áudio principal'}</span>
                    </button>

                    {mainAudioPath && !mainUploading && (
                      <button
                        type="button"
                        onClick={handleRemoveMainAudio}
                        className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md bg-surface-container-high text-error border border-error/30 hover:bg-error-container hover:text-on-error-container font-label text-label-md transition-colors duration-state-change"
                      >
                        <Icon name="delete" className="text-lg" />
                        <span>Remover</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Lista dinâmica de Guias Vocais */}
                <div className="flex flex-col gap-3">
                  {guides.map((guide) => (
                    <div
                      key={guide.localKey}
                      className={`bg-surface-container rounded-md p-4 border flex flex-col gap-3 ${
                        guide.error
                          ? 'border-error/50'
                          : guide.uploading
                          ? 'border-primary/50'
                          : 'border-outline-variant/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex flex-col gap-1.5 flex-1">
                          <span className="font-label text-label-md text-on-surface-variant">
                            Nome da guia vocal
                          </span>
                          <input
                            type="text"
                            value={guide.name}
                            onChange={(e) => handleGuideNameChange(guide.localKey, e.target.value)}
                            placeholder="Ex.: Ministro, Voz 1, Voz 2"
                            className="w-full min-h-11 px-3 py-2 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-title text-title-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                          />
                        </label>
                        {guide.audio_path && !guide.uploading && (
                          <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-success text-on-success shrink-0 mt-7">
                            Enviado ✓
                          </span>
                        )}
                      </div>

                      {guide.audio_filename && !guide.uploading && (
                        <span className="font-body text-body-md text-on-surface-variant truncate">
                          Arquivo: {guide.audio_filename}
                        </span>
                      )}

                      {guide.uploading && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-body-md text-on-surface">
                              Enviando áudio da guia...
                            </span>
                            <span className="font-mono text-mono-md text-primary tabular-nums">
                              {guide.progress}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all duration-state-change"
                              style={{ width: `${guide.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {guide.error && (
                        <div className="rounded-md bg-error-container p-3 flex items-start gap-2.5 text-on-error-container" role="alert">
                          <Icon name="error" className="text-xl shrink-0" />
                          <p className="font-body text-body-md">{guide.error}</p>
                        </div>
                      )}

                      <input
                        ref={(el) => {
                          guideFileInputsRef.current[guide.localKey] = el;
                        }}
                        type="file"
                        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                        onChange={(e) => void handleGuideFileSelected(guide.localKey, e)}
                        className="sr-only"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={guide.uploading}
                          onClick={() => guideFileInputsRef.current[guide.localKey]?.click()}
                          className={
                            guide.audio_path
                              ? 'inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-md transition-colors duration-state-change disabled:opacity-50'
                              : 'inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-md transition-colors duration-state-change disabled:opacity-50'
                          }
                        >
                          <Icon name={guide.audio_path ? 'swap_horiz' : 'upload_file'} className="text-lg" />
                          <span>
                            {guide.audio_path ? 'Substituir arquivo' : 'Escolher arquivo de áudio'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={guide.uploading}
                          onClick={() => handleRemoveGuide(guide)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md bg-surface-container-high text-error border border-error/30 hover:bg-error-container hover:text-on-error-container font-label text-label-md transition-colors duration-state-change disabled:opacity-50"
                        >
                          <Icon name="delete" className="text-lg" />
                          <span>Remover guia</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddGuide}
                  className="inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-lg transition-colors duration-state-change"
                >
                  <Icon name="add" className="text-xl" />
                  <span>Adicionar guia vocal</span>
                </button>
              </section>
            </div>

            {/* Botão Salvar no rodapé (útil principalmente no celular) */}
            <div className="flex flex-col sm:flex-row gap-3 pb-8">
              <button
                type="submit"
                disabled={saving || anyUploadInProgress}
                className="inline-flex items-center justify-center gap-2 min-h-12 flex-1 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Icon name="progress_activity" className="text-xl animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Icon name="save" className="text-xl" />
                    <span>{isEditing ? 'Salvar alterações' : 'Cadastrar música'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
