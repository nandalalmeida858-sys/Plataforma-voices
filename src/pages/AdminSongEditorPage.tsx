import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  AudioWaveform,
  CheckCircle2,
  Info,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { DynamicPageBackground } from '../components/DynamicPageBackground';
import { ThemeSelector } from '../components/ThemeSelector';
import { VoicersLoader } from '../components/VoicersLoader';
import { useAuth } from '../contexts/AuthContext';
import {
  formatDuration,
  parseDurationInput,
  translateSupabaseError,
} from '../lib/formatters';
import { inferTrackRole } from '../lib/musicKeys';
import {
  checkSeparationConfiguration,
  pollSeparationJob,
  requestAutomaticSeparation,
  type SeparationStatusResponse,
} from '../lib/separationService';
import {
  detectAudioDuration,
  fetchLatestSeparationJob,
  fetchSongById,
  insertSongGuidesCompatible,
  removeStorageFiles,
  uploadAudioWithProgress,
  validateAudioFile,
} from '../lib/songsService';
import { getSupabaseClient } from '../lib/supabase';
import type { SeparationJob, TrackRole } from '../types/database';

interface GuideDraft {
  localId: string;
  dbId: string | null;
  name: string;
  trackRole: TrackRole;
  audioPath: string | null;
  audioFilename: string | null;
  uploadStatus: 'idle' | 'uploading' | 'done' | 'error';
  uploadProgress: number;
  uploadError: string | null;
}

const ROLE_OPTIONS: Array<{ value: TrackRole; label: string }> = [
  { value: 'voz_principal', label: 'Voz principal' },
  { value: 'backing_vocals', label: 'Backing vocals' },
  { value: 'vocais_completos', label: 'Vocais completos' },
  { value: 'instrumental', label: 'Instrumental (base)' },
  { value: 'outro', label: 'Outro / guia personalizada' },
];

export function AdminSongEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id && id !== 'nova');
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [loadingSong, setLoadingSong] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Campos da música
  const [title, setTitle] = useState('');
  const [artistOrVersion, setArtistOrVersion] = useState('');
  const [originalKey, setOriginalKey] = useState('');
  const [bpmInput, setBpmInput] = useState('');
  const [durationInput, setDurationInput] = useState('');
  const [lyrics, setLyrics] = useState('');

  // Áudio principal
  const [mainAudioPath, setMainAudioPath] = useState<string | null>(null);
  const [mainAudioFilename, setMainAudioFilename] = useState<string | null>(null);
  const [mainUploadStatus, setMainUploadStatus] = useState<
    'idle' | 'uploading' | 'done' | 'error'
  >('idle');
  const [mainUploadProgress, setMainUploadProgress] = useState(0);
  const [mainUploadError, setMainUploadError] = useState<string | null>(null);

  // Separação automática de vocais (Replicate Demucs)
  const [separationConfig, setSeparationConfig] =
    useState<SeparationStatusResponse | null>(null);
  const [latestJob, setLatestJob] = useState<SeparationJob | null>(null);
  const [activePollingJobId, setActivePollingJobId] = useState<string | null>(null);
  const [startingSeparation, setStartingSeparation] = useState(false);
  const [separationFeedback, setSeparationFeedback] = useState<string | null>(null);

  // Guias vocais
  const [guides, setGuides] = useState<GuideDraft[]>([]);

  // Rastreamento para limpeza segura no Storage (apenas após salvar)
  const pathsToDeleteOnSaveRef = useRef<string[]>([]);
  const uploadedDuringSessionRef = useRef<string[]>([]);
  const mainFileInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const loadExistingSong = useCallback(async () => {
    if (!isEditing || !id) return;
    setLoadingSong(true);
    setLoadError(null);
    try {
      const [song, job] = await Promise.all([
        fetchSongById(id),
        fetchLatestSeparationJob(id),
      ]);
      if (!song) {
        setLoadError('Música não encontrada.');
      } else {
        setTitle(song.title);
        setArtistOrVersion(song.artist_or_version ?? '');
        setOriginalKey(song.original_key ?? '');
        setBpmInput(song.bpm ? String(song.bpm) : '');
        setDurationInput(formatDuration(song.duration_seconds) ?? '');
        setLyrics(song.lyrics ?? '');
        setMainAudioPath(song.main_audio_path);
        setMainAudioFilename(song.main_audio_filename);
        setMainUploadStatus(song.main_audio_path ? 'done' : 'idle');
        setLatestJob(job);
        if (job && (job.status === 'queued' || job.status === 'processing')) {
          setActivePollingJobId(job.id);
        }
        setGuides(
          (song.song_guides ?? []).map((g) => ({
            localId: g.id,
            dbId: g.id,
            name: g.name,
            trackRole: inferTrackRole(g.track_role, g.name),
            audioPath: g.audio_path,
            audioFilename: g.audio_filename,
            uploadStatus: 'done',
            uploadProgress: 100,
            uploadError: null,
          }))
        );
      }
    } catch (err) {
      setLoadError(
        translateSupabaseError(err, 'Não foi possível carregar os dados da música.')
      );
    } finally {
      setLoadingSong(false);
    }
  }, [id, isEditing]);

  useEffect(() => {
    void loadExistingSong();
  }, [loadExistingSong]);

  useEffect(() => {
    let active = true;
    void checkSeparationConfiguration().then((res) => {
      if (active) setSeparationConfig(res);
    });
    return () => {
      active = false;
    };
  }, []);

  // Polling automático quando há separação vocal em andamento no Replicate
  useEffect(() => {
    if (!activePollingJobId) return;
    let cancelled = false;

    const checkOnce = async () => {
      try {
        const res = await pollSeparationJob(activePollingJobId);
        if (cancelled) return;
        setSeparationConfig(res);
        setSeparationFeedback(res.message);

        if (res.status === 'completed') {
          setActivePollingJobId(null);
          await loadExistingSong();
        } else if (res.status === 'failed' || res.status === 'not_configured') {
          setActivePollingJobId(null);
          if (id) {
            const refreshedJob = await fetchLatestSeparationJob(id);
            if (!cancelled) setLatestJob(refreshedJob);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setActivePollingJobId(null);
          setSeparationFeedback(
            err instanceof Error
              ? err.message
              : 'Erro ao acompanhar o andamento da separação.'
          );
        }
      }
    };

    const timer = window.setInterval(() => {
      void checkOnce();
    }, 3500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activePollingJobId, id, loadExistingSong]);

  const handleMainAudioFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateAudioFile(file);
    if (validationError) {
      setMainUploadStatus('error');
      setMainUploadError(validationError);
      return;
    }

    setMainUploadStatus('uploading');
    setMainUploadProgress(0);
    setMainUploadError(null);
    setSaveSuccess(null);

    try {
      const [uploaded, detectedDuration] = await Promise.all([
        uploadAudioWithProgress(file, 'principal', (pct) => {
          setMainUploadProgress(pct);
        }),
        detectAudioDuration(file),
      ]);

      if (mainAudioPath) {
        if (uploadedDuringSessionRef.current.includes(mainAudioPath)) {
          void removeStorageFiles([mainAudioPath]).catch(() => undefined);
          uploadedDuringSessionRef.current =
            uploadedDuringSessionRef.current.filter((p) => p !== mainAudioPath);
        } else {
          pathsToDeleteOnSaveRef.current.push(mainAudioPath);
        }
      }

      uploadedDuringSessionRef.current.push(uploaded.path);
      setMainAudioPath(uploaded.path);
      setMainAudioFilename(uploaded.filename);
      setMainUploadStatus('done');
      setMainUploadProgress(100);

      if (!durationInput.trim() && detectedDuration) {
        const formatted = formatDuration(detectedDuration);
        if (formatted) setDurationInput(formatted);
      }
    } catch (err) {
      setMainUploadStatus('error');
      setMainUploadError(
        translateSupabaseError(err, 'Não foi possível enviar o áudio principal.')
      );
    }
  };

  const handleRemoveMainAudio = () => {
    if (!mainAudioPath) return;
    if (uploadedDuringSessionRef.current.includes(mainAudioPath)) {
      void removeStorageFiles([mainAudioPath]).catch(() => undefined);
      uploadedDuringSessionRef.current = uploadedDuringSessionRef.current.filter(
        (p) => p !== mainAudioPath
      );
    } else {
      pathsToDeleteOnSaveRef.current.push(mainAudioPath);
    }
    setMainAudioPath(null);
    setMainAudioFilename(null);
    setMainUploadStatus('idle');
    setMainUploadProgress(0);
    setMainUploadError(null);
  };

  const handleAddGuide = () => {
    const presets: Array<{ name: string; role: TrackRole }> = [
      { name: 'Voz principal', role: 'voz_principal' },
      { name: 'Backing vocals', role: 'backing_vocals' },
      { name: 'Vocais completos', role: 'vocais_completos' },
      { name: 'Instrumental (base)', role: 'instrumental' },
    ];
    const preset = presets[guides.length] ?? {
      name: `Guia ${guides.length + 1}`,
      role: 'outro' as TrackRole,
    };

    setGuides((prev) => [
      ...prev,
      {
        localId: `new_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        dbId: null,
        name: preset.name,
        trackRole: preset.role,
        audioPath: null,
        audioFilename: null,
        uploadStatus: 'idle',
        uploadProgress: 0,
        uploadError: null,
      },
    ]);
  };

  const handleGuideNameChange = (localId: string, value: string) => {
    setGuides((prev) =>
      prev.map((g) => (g.localId === localId ? { ...g, name: value } : g))
    );
  };

  const handleGuideRoleChange = (localId: string, role: TrackRole) => {
    setGuides((prev) =>
      prev.map((g) => (g.localId === localId ? { ...g, trackRole: role } : g))
    );
  };

  const handleGuideFileChange = async (
    localId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateAudioFile(file);
    if (validationError) {
      setGuides((prev) =>
        prev.map((g) =>
          g.localId === localId
            ? {
                ...g,
                uploadStatus: 'error',
                uploadError: validationError,
              }
            : g
        )
      );
      return;
    }

    setGuides((prev) =>
      prev.map((g) =>
        g.localId === localId
          ? {
              ...g,
              uploadStatus: 'uploading',
              uploadProgress: 0,
              uploadError: null,
            }
          : g
      )
    );
    setSaveSuccess(null);

    try {
      const uploaded = await uploadAudioWithProgress(file, 'guias', (pct) => {
        setGuides((prev) =>
          prev.map((g) =>
            g.localId === localId ? { ...g, uploadProgress: pct } : g
          )
        );
      });

      setGuides((prev) =>
        prev.map((g) => {
          if (g.localId !== localId) return g;
          if (g.audioPath) {
            if (uploadedDuringSessionRef.current.includes(g.audioPath)) {
              void removeStorageFiles([g.audioPath]).catch(() => undefined);
              uploadedDuringSessionRef.current =
                uploadedDuringSessionRef.current.filter(
                  (p) => p !== g.audioPath
                );
            } else {
              pathsToDeleteOnSaveRef.current.push(g.audioPath);
            }
          }
          uploadedDuringSessionRef.current.push(uploaded.path);
          return {
            ...g,
            audioPath: uploaded.path,
            audioFilename: uploaded.filename,
            uploadStatus: 'done',
            uploadProgress: 100,
            uploadError: null,
          };
        })
      );
    } catch (err) {
      const errText = translateSupabaseError(
        err,
        'Não foi possível enviar o arquivo desta guia vocal.'
      );
      setGuides((prev) =>
        prev.map((g) =>
          g.localId === localId
            ? { ...g, uploadStatus: 'error', uploadError: errText }
            : g
        )
      );
    }
  };

  const handleRemoveGuide = (localId: string) => {
    setGuides((prev) => {
      const target = prev.find((g) => g.localId === localId);
      if (target?.audioPath) {
        if (uploadedDuringSessionRef.current.includes(target.audioPath)) {
          void removeStorageFiles([target.audioPath]).catch(() => undefined);
          uploadedDuringSessionRef.current =
            uploadedDuringSessionRef.current.filter(
              (p) => p !== target.audioPath
            );
        } else {
          pathsToDeleteOnSaveRef.current.push(target.audioPath);
        }
      }
      return prev.filter((g) => g.localId !== localId);
    });
  };

  const handleTriggerSeparation = async () => {
    if (!isEditing || !id || !mainAudioPath) return;
    setStartingSeparation(true);
    setSeparationFeedback(null);
    try {
      const result = await requestAutomaticSeparation({
        songId: id,
        sourceAudioPath: mainAudioPath,
      });
      setSeparationConfig(result);
      setSeparationFeedback(result.message);
      if (
        result.jobId &&
        (result.status === 'queued' || result.status === 'processing')
      ) {
        setActivePollingJobId(result.jobId);
      }
    } catch (err) {
      setSeparationFeedback(
        err instanceof Error
          ? err.message
          : 'Não foi possível solicitar a separação automática.'
      );
    } finally {
      setStartingSeparation(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaveSuccess(null);

    if (!title.trim()) {
      setFormError('Informe o título da música.');
      return;
    }

    let parsedBpm: number | null = null;
    if (bpmInput.trim()) {
      const num = Number(bpmInput.trim());
      if (!Number.isInteger(num) || num < 30 || num > 260) {
        setFormError('Informe um BPM válido entre 30 e 260.');
        return;
      }
      parsedBpm = num;
    }

    const durationParsed = parseDurationInput(durationInput);
    if (!durationParsed.valid) {
      setFormError(
        'Duração inválida. Use o formato mm:ss (por exemplo, 04:35) ou deixe em branco.'
      );
      return;
    }

    if (
      mainUploadStatus === 'uploading' ||
      guides.some((g) => g.uploadStatus === 'uploading')
    ) {
      setFormError('Aguarde o término do envio dos arquivos antes de salvar.');
      return;
    }

    for (const guide of guides) {
      if (!guide.name.trim()) {
        setFormError('Preencha o nome de todas as guias vocais adicionadas.');
        return;
      }
      if (!guide.audioPath || !guide.audioFilename) {
        setFormError(
          `Envie o arquivo de áudio da guia "${guide.name.trim()}" ou remova a guia antes de salvar.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      const songPayload = {
        title: title.trim(),
        artist_or_version: artistOrVersion.trim() || null,
        original_key: originalKey.trim() || null,
        bpm: parsedBpm,
        duration_seconds: durationParsed.seconds,
        lyrics: lyrics.trim() || null,
        main_audio_path: mainAudioPath,
        main_audio_filename: mainAudioFilename,
      };

      let savedSongId = id ?? '';

      if (isEditing && id) {
        const { error: updateErr } = await supabase
          .from('songs')
          .update(songPayload)
          .eq('id', id);

        if (updateErr) throw updateErr;

        const { error: delGuidesErr } = await supabase
          .from('song_guides')
          .delete()
          .eq('song_id', id);

        if (delGuidesErr) throw delGuidesErr;
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('songs')
          .insert({
            ...songPayload,
            created_by: user?.id ?? null,
          })
          .select('id')
          .single();

        if (insertErr || !inserted) {
          throw insertErr ?? new Error('Não foi possível criar a música.');
        }
        savedSongId = inserted.id;
      }

      if (guides.length > 0) {
        const guideRows = guides.map((g, idx) => ({
          song_id: savedSongId,
          name: g.name.trim(),
          track_role: g.trackRole,
          audio_path: g.audioPath!,
          audio_filename: g.audioFilename!,
          sort_order: idx,
        }));

        await insertSongGuidesCompatible(guideRows);
      }

      if (pathsToDeleteOnSaveRef.current.length > 0) {
        const oldPaths = [...pathsToDeleteOnSaveRef.current];
        pathsToDeleteOnSaveRef.current = [];
        void removeStorageFiles(oldPaths).catch(() => undefined);
      }
      uploadedDuringSessionRef.current = [];

      if (!isEditing) {
        navigate(`/admin/musicas/${savedSongId}`, { replace: true });
      }
      setSaveSuccess('Alterações salvas com sucesso!');
    } catch (err) {
      setFormError(
        translateSupabaseError(err, 'Não foi possível salvar a música.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const isSeparationConfigured = Boolean(separationConfig?.configured);
  const isPollingSeparation = Boolean(activePollingJobId);

  return (
    <div className="relative min-h-screen flex flex-col bg-surface text-on-surface">
      <DynamicPageBackground />

      {/* Cabeçalho protegido da Área Administrativa */}
      <header className="relative z-20 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/50 px-5 lg:px-8 py-4 sticky top-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="voicers-btn-secondary inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-xl text-on-surface font-label text-label-md"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Voltar à lista</span>
            </Link>
            <span className="font-label text-label-sm text-tertiary">
              Voicers · Área Administrativa
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSelector compact />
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
        <section className="flex flex-col gap-1">
          <h1 className="font-display text-headline-md lg:text-headline-lg text-on-surface tracking-wide">
            {isEditing
              ? `${title.trim() || 'Editar música'} — Edição e arquivos`
              : 'Cadastrar nova música'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Envie arquivos de áudio autorizados pela equipe (MP3, WAV, M4A ou OGG até 25 MB).
          </p>
        </section>

        {loadingSong && (
          <section
            aria-busy="true"
            className="bg-surface-container-low rounded-2xl p-6 border border-outline-variant/60 vozes-card flex items-center"
          >
            <VoicersLoader
              label="Carregando informações da música..."
              subtitle="Preparando letra, áudio principal e guias vocais."
            />
          </section>
        )}

        {!loadingSong && loadError && (
          <section
            role="alert"
            className="bg-surface-container-low rounded-2xl p-6 border border-error/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 vozes-card"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-error shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-body text-body-md text-on-surface-variant">
                {loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadExistingSong()}
              className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-on-surface font-label text-label-md shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </section>
        )}

        {!loadingSong && !loadError && (
          <form onSubmit={handleSave} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Coluna Esquerda: Metadados e Letra */}
              <section
                aria-labelledby="song-info-heading"
                className="lg:col-span-6 bg-surface-container-low/95 rounded-2xl p-5 lg:p-6 border border-outline-variant/60 vozes-card flex flex-col gap-4"
              >
                <h2
                  id="song-info-heading"
                  className="font-title text-title-lg text-on-surface"
                >
                  Informações da música
                </h2>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Título da música *
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Bondade de Deus"
                    className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Intérprete ou versão
                  </span>
                  <input
                    type="text"
                    value={artistOrVersion}
                    onChange={(e) => setArtistOrVersion(e.target.value)}
                    placeholder="Ex.: Isaías Saad · Versão da equipe"
                    className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">
                      Tom original
                    </span>
                    <input
                      type="text"
                      value={originalKey}
                      onChange={(e) => setOriginalKey(e.target.value)}
                      placeholder="Ex.: G"
                      className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">
                      BPM
                    </span>
                    <input
                      type="number"
                      min={30}
                      max={260}
                      value={bpmInput}
                      onChange={(e) => setBpmInput(e.target.value)}
                      placeholder="Ex.: 68"
                      className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-lg tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-label text-label-lg text-on-surface">
                      Duração (mm:ss)
                    </span>
                    <input
                      type="text"
                      value={durationInput}
                      onChange={(e) => setDurationInput(e.target.value)}
                      placeholder="Opcional (04:30)"
                      className="w-full min-h-12 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-mono text-body-lg tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    Letra
                  </span>
                  <textarea
                    rows={8}
                    value={lyrics}
                    onChange={(e) => setLyrics(e.target.value)}
                    placeholder="Cole a letra separando estrofes e refrão com uma linha em branco..."
                    className="w-full p-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </section>

              {/* Coluna Direita: Áudio principal, separação automática Replicate e guias manuais */}
              <section
                aria-labelledby="audio-uploads-heading"
                className="lg:col-span-6 bg-surface-container-low/95 rounded-2xl p-5 lg:p-6 border border-outline-variant/60 vozes-card flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1">
                  <h2
                    id="audio-uploads-heading"
                    className="font-title text-title-lg text-on-surface"
                  >
                    Áudio principal e guias vocais
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Envie a faixa principal e gere ou cadastre guias vocais (Soprano, Contralto, Tenor, Base ou Voz principal).
                  </p>
                </div>

                {/* Áudio Principal */}
                <div className="bg-surface-container rounded-xl p-4 border border-outline-variant/60 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface">
                        Áudio principal
                      </span>
                      <span className="font-body text-body-md text-on-surface-variant truncate">
                        {mainAudioFilename ?? 'Nenhum arquivo enviado'}
                      </span>
                    </div>

                    {mainUploadStatus === 'done' && mainAudioPath && (
                      <span className="font-label text-label-sm px-2.5 py-1 rounded-md bg-success text-on-success shrink-0">
                        Enviado ✓
                      </span>
                    )}
                  </div>

                  {mainUploadStatus === 'uploading' && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-body text-body-md text-on-surface">
                          Enviando áudio principal...
                        </span>
                        <span className="font-mono text-mono-md text-primary tabular-nums">
                          {mainUploadProgress}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${mainUploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {mainUploadError && (
                    <div
                      role="alert"
                      className="rounded-lg bg-error-container p-3 flex items-start gap-2.5 text-on-error-container"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="font-body text-body-md">{mainUploadError}</p>
                    </div>
                  )}

                  <input
                    ref={mainFileInputRef}
                    type="file"
                    accept=".mp3,.wav,.m4a,.aac,.ogg,audio/*"
                    onChange={(e) => void handleMainAudioFileChange(e)}
                    className="sr-only"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={mainUploadStatus === 'uploading'}
                      onClick={() => mainFileInputRef.current?.click()}
                      className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 flex-1 px-4 py-2 rounded-xl text-on-surface font-label text-label-md disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {mainAudioPath ? 'Substituir arquivo' : 'Enviar áudio principal'}
                      </span>
                    </button>

                    {mainAudioPath && mainUploadStatus !== 'uploading' && (
                      <button
                        type="button"
                        onClick={handleRemoveMainAudio}
                        aria-label="Remover áudio principal"
                        className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 rounded-xl bg-surface-container-high text-error border border-outline-variant hover:border-error font-label text-label-md"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Remover</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Painel de Separação Automática de Vocais (Replicate Demucs) */}
                <div className="bg-surface-container rounded-xl p-4 border border-outline-variant/60 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AudioWaveform className="w-4 h-4 text-primary" aria-hidden="true" />
                      <span className="font-title text-title-md text-on-surface">
                        Separação automática de vocais
                      </span>
                    </div>
                    <span
                      className={
                        isSeparationConfigured
                          ? 'font-label text-label-sm px-2.5 py-0.5 rounded-md bg-success text-on-success'
                          : 'font-label text-label-sm px-2.5 py-0.5 rounded-md bg-surface-container-high text-warning border border-warning/40'
                      }
                    >
                      {isSeparationConfigured
                        ? `Ativa (${separationConfig?.provider})`
                        : 'Não configurada no servidor'}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-on-surface-variant">
                    Com o provedor Replicate Demucs configurado no servidor, o áudio principal gera automaticamente as faixas de{' '}
                    <strong className="text-on-surface">Vocais isolados</strong> e{' '}
                    <strong className="text-on-surface">Instrumental</strong> direto nas guias abaixo.
                  </p>

                  {latestJob && !isPollingSeparation && (
                    <div className="rounded-lg bg-surface-container-low p-3 border border-outline-variant/50 flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Último processamento registrado:
                      </span>
                      <span className="font-mono text-label-sm text-on-surface">
                        {latestJob.status === 'queued'
                          ? 'Na fila'
                          : latestJob.status === 'processing'
                            ? 'Processando'
                            : latestJob.status === 'completed'
                              ? 'Concluído'
                              : latestJob.status === 'failed'
                                ? 'Erro'
                                : 'Não configurado'}
                      </span>
                    </div>
                  )}

                  {isPollingSeparation && (
                    <div className="rounded-xl bg-surface-container-high border border-primary/45 px-4 py-3">
                      <VoicersLoader
                        compact
                        label="Separando faixas de voz e instrumental..."
                        subtitle="Isso leva cerca de 30 a 90 segundos. As guias aparecerão automaticamente."
                      />
                    </div>
                  )}

                  {separationFeedback && !isPollingSeparation && (
                    <div
                      role="status"
                      className="rounded-lg bg-surface-container-high border border-outline-variant p-3 flex items-start gap-2.5"
                    >
                      <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="font-body text-body-md text-on-surface">
                        {separationFeedback}
                      </p>
                    </div>
                  )}

                  {isSeparationConfigured ? (
                    <button
                      type="button"
                      disabled={
                        !isEditing ||
                        !mainAudioPath ||
                        startingSeparation ||
                        isPollingSeparation
                      }
                      onClick={() => void handleTriggerSeparation()}
                      className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl font-label text-label-md disabled:opacity-45"
                    >
                      {startingSeparation || isPollingSeparation ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>
                            {isPollingSeparation
                              ? 'Processando no servidor...'
                              : 'Enviando para fila...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <AudioWaveform className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {!isEditing
                              ? 'Salve a música primeiro para separar'
                              : !mainAudioPath
                                ? 'Envie o áudio principal primeiro'
                                : 'Separar vocais automaticamente'}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="font-body text-label-sm text-on-surface-variant">
                      Adicione <code className="font-mono">VOCAL_SEPARATION_API_KEY</code> (Replicate) e{' '}
                      <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> no Netlify para ativar, ou envie suas guias manualmente abaixo.
                    </p>
                  )}
                </div>

                {/* Guias Vocais Dinâmicas (Upload Manual Preservado) */}
                <div className="flex flex-col gap-3">
                  {guides.map((guide) => (
                    <div
                      key={guide.localId}
                      className={
                        guide.uploadStatus === 'error'
                          ? 'bg-surface-container rounded-xl p-4 border border-error/50 flex flex-col gap-3'
                          : guide.uploadStatus === 'uploading'
                            ? 'bg-surface-container rounded-xl p-4 border border-primary/50 flex flex-col gap-3'
                            : 'bg-surface-container rounded-xl p-4 border border-outline-variant/60 flex flex-col gap-3'
                      }
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <label className="flex flex-col gap-1.5 sm:col-span-6">
                          <span className="font-label text-label-md text-on-surface-variant">
                            Nome da guia *
                          </span>
                          <input
                            type="text"
                            required
                            value={guide.name}
                            onChange={(e) =>
                              handleGuideNameChange(guide.localId, e.target.value)
                            }
                            placeholder="Ex.: Voz principal, Soprano, Contralto"
                            className="w-full min-h-11 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-1.5 sm:col-span-5">
                          <span className="font-label text-label-md text-on-surface-variant">
                            Tipo de faixa
                          </span>
                          <select
                            value={guide.trackRole}
                            onChange={(e) =>
                              handleGuideRoleChange(
                                guide.localId,
                                e.target.value as TrackRole
                              )
                            }
                            className="w-full min-h-11 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleRemoveGuide(guide.localId)}
                          aria-label={`Remover guia ${guide.name || 'vocal'}`}
                          className="inline-flex items-center justify-center w-full sm:w-11 h-11 rounded-lg bg-surface-container-high text-error border border-outline-variant hover:border-error shrink-0 sm:col-span-1"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {guide.audioFilename && guide.uploadStatus !== 'uploading' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-body text-body-md text-on-surface-variant truncate">
                            {guide.audioFilename}
                          </span>
                          {guide.uploadStatus === 'done' && (
                            <span className="font-label text-label-sm px-2.5 py-0.5 rounded-md bg-success text-on-success shrink-0">
                              Enviado ✓
                            </span>
                          )}
                        </div>
                      )}

                      {guide.uploadStatus === 'uploading' && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-body-md text-on-surface">
                              Enviando guia vocal...
                            </span>
                            <span className="font-mono text-mono-md text-primary tabular-nums">
                              {guide.uploadProgress}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${guide.uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {guide.uploadError && (
                        <div
                          role="alert"
                          className="rounded-lg bg-error-container p-3 flex items-start gap-2.5 text-on-error-container"
                        >
                          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                          <p className="font-body text-body-md">
                            {guide.uploadError}
                          </p>
                        </div>
                      )}

                      <label className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-on-surface font-label text-label-md cursor-pointer">
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {guide.audioPath ? 'Substituir arquivo' : 'Escolher áudio da guia'}
                        </span>
                        <input
                          type="file"
                          accept=".mp3,.wav,.m4a,.aac,.ogg,audio/*"
                          disabled={guide.uploadStatus === 'uploading'}
                          onChange={(e) =>
                            void handleGuideFileChange(guide.localId, e)
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddGuide}
                    className="voicers-btn-secondary inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-xl text-on-surface font-label text-label-lg"
                  >
                    <Plus className="w-5 h-5" aria-hidden="true" />
                    <span>Adicionar guia vocal</span>
                  </button>
                </div>
              </section>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-error-container p-4 flex items-start gap-3 text-on-error-container"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-body text-body-md">{formError}</p>
              </div>
            )}

            {saveSuccess && (
              <div
                role="status"
                className="rounded-xl bg-success p-4 flex items-center justify-between gap-3 text-on-success"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-title text-title-md">{saveSuccess}</span>
                </div>
                <Link
                  to="/admin"
                  className="font-label text-label-md underline shrink-0"
                >
                  Ver todas as músicas
                </Link>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pb-8">
              <button
                type="submit"
                disabled={saving}
                className="voicers-btn-primary inline-flex items-center justify-center gap-2 min-h-12 flex-1 sm:flex-initial sm:min-w-60 px-6 py-3 rounded-xl font-label text-label-lg disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {isEditing ? 'Salvar alterações' : 'Cadastrar música'}
                    </span>
                  </>
                )}
              </button>

              <Link
                to="/admin"
                className="voicers-btn-secondary inline-flex items-center justify-center min-h-12 px-5 py-3 rounded-xl text-on-surface font-label text-label-lg"
              >
                Cancelar
              </Link>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
