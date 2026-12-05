import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Home,
  Info,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  VolumeX,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SongArtwork } from '../components/SongArtwork';
import { ThemeSelector } from '../components/ThemeSelector';
import { MetronomeEngine } from '../lib/audioEngine';
import { formatDuration, translateSupabaseError } from '../lib/formatters';
import {
  formatSemitoneDelta,
  getTrackRoleLabel,
  inferTrackRole,
  MAX_SEMITONES,
  MIN_SEMITONES,
  transposeKey,
} from '../lib/musicKeys';
import { PitchShiftPlayer } from '../lib/pitchShiftPlayer';
import {
  createSignedAudioUrl,
  fetchLatestSeparationJob,
  fetchSongById,
} from '../lib/songsService';
import { useVozesEntrance } from '../lib/useVozesMotion';
import type { SeparationJob, SongWithGuides, TrackRole } from '../types/database';

interface AudioTrackOption {
  id: string;
  label: string;
  role: TrackRole | 'audio_principal';
  roleLabel: string;
  storagePath: string;
}

export function PracticePage() {
  const { id } = useParams<{ id: string }>();
  const mainRef = useRef<HTMLElement | null>(null);

  const [song, setSong] = useState<SongWithGuides | null>(null);
  const [latestJob, setLatestJob] = useState<SeparationJob | null>(null);
  const [loadingSong, setLoadingSong] = useState(true);
  const [songError, setSongError] = useState<string | null>(null);

  // Áudio principal (modo original) e motor de transposição (AudioWorklet)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pitchEngineRef = useRef<PitchShiftPlayer | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const shouldAutoPlayRef = useRef(false);

  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Transposição real de tom (mantendo o andamento)
  const [semitones, setSemitones] = useState(0);
  const [pitchPreparing, setPitchPreparing] = useState(false);
  const [pitchError, setPitchError] = useState<string | null>(null);

  const semitonesRef = useRef(semitones);
  useEffect(() => {
    semitonesRef.current = semitones;
  }, [semitones]);

  // Metrônomo
  const metronomeRef = useRef<MetronomeEngine | null>(null);
  const [bpm, setBpm] = useState(72);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(0);

  const loadSong = useCallback(async () => {
    if (!id) {
      setSongError('Identificador da música não informado.');
      setLoadingSong(false);
      return;
    }

    setLoadingSong(true);
    setSongError(null);
    try {
      const [data, job] = await Promise.all([
        fetchSongById(id),
        fetchLatestSeparationJob(id),
      ]);
      if (!data) {
        setSong(null);
        setLatestJob(null);
        setSongError('Esta música não foi encontrada ou foi removida.');
      } else {
        setSong(data);
        setLatestJob(job);
        setBpm(data.bpm ?? 72);
        setDuration(data.duration_seconds ?? 0);
      }
    } catch (err) {
      setSongError(
        translateSupabaseError(err, 'Não foi possível carregar a música.')
      );
    } finally {
      setLoadingSong(false);
    }
  }, [id]);

  useEffect(() => {
    void loadSong();
  }, [loadSong]);

  useVozesEntrance(mainRef, [loadingSong]);

  // Inicializa o motor de transposição AudioWorklet uma vez
  useEffect(() => {
    const engine = new PitchShiftPlayer({
      onTimeUpdate: (secs) => {
        if (semitonesRef.current !== 0) {
          setCurrentTime(secs);
        }
      },
      onDurationChange: (secs) => {
        if (Number.isFinite(secs) && secs > 0) {
          setDuration(secs);
        }
      },
      onEnded: () => {
        if (semitonesRef.current !== 0) {
          setIsPlaying(false);
          setCurrentTime(0);
        }
      },
      onPlayStateChange: (playing) => {
        if (semitonesRef.current !== 0) {
          setIsPlaying(playing);
        }
      },
      onError: (msg) => {
        setPitchError(msg);
        setIsPlaying(false);
      },
    });

    pitchEngineRef.current = engine;
    return () => {
      engine.dispose();
      pitchEngineRef.current = null;
    };
  }, []);

  const tracks = useMemo<AudioTrackOption[]>(() => {
    if (!song) return [];
    const list: AudioTrackOption[] = [];
    if (song.main_audio_path) {
      list.push({
        id: 'main',
        label: 'Áudio principal',
        role: 'audio_principal',
        roleLabel: getTrackRoleLabel('audio_principal'),
        storagePath: song.main_audio_path,
      });
    }
    for (const guide of song.song_guides) {
      const role = inferTrackRole(guide.track_role, guide.name);
      list.push({
        id: guide.id,
        label: guide.name,
        role,
        roleLabel: getTrackRoleLabel(role),
        storagePath: guide.audio_path,
      });
    }
    return list;
  }, [song]);

  // Seleciona a primeira faixa disponível ao carregar a música
  useEffect(() => {
    if (tracks.length > 0 && !tracks.some((t) => t.id === selectedTrackId)) {
      setSelectedTrackId(tracks[0].id);
    } else if (tracks.length === 0) {
      setSelectedTrackId(null);
    }
  }, [selectedTrackId, tracks]);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? null,
    [selectedTrackId, tracks]
  );

  // Gera URL assinada quando a faixa muda e prepara o motor se estiver transposto
  useEffect(() => {
    const engine = pitchEngineRef.current;
    engine?.clearActiveTrack();

    if (!activeTrack) {
      setSignedUrl(null);
      setAudioError(null);
      setPitchError(null);
      setAudioLoading(false);
      setPitchPreparing(false);
      return;
    }

    let cancelled = false;
    setAudioLoading(true);
    setAudioError(null);
    setPitchError(null);

    createSignedAudioUrl(activeTrack.storagePath)
      .then(async (url) => {
        if (cancelled) return;
        setSignedUrl(url);

        if (semitonesRef.current !== 0 && engine) {
          setPitchPreparing(true);
          try {
            const buffer = await engine.prepareTrack(activeTrack.storagePath, url);
            if (cancelled) return;
            engine.setSemitones(semitonesRef.current);
            setDuration(buffer.duration);
            const seekTarget = Math.min(
              pendingSeekRef.current ?? 0,
              buffer.duration
            );
            pendingSeekRef.current = null;
            setCurrentTime(seekTarget);
            engine.seek(seekTarget);
            setAudioLoading(false);
            setPitchPreparing(false);

            if (shouldAutoPlayRef.current) {
              shouldAutoPlayRef.current = false;
              await engine.play(seekTarget);
            }
          } catch (err) {
            if (cancelled) return;
            setPitchPreparing(false);
            setAudioLoading(false);
            setSemitones(0);
            setPitchError(
              err instanceof Error
                ? err.message
                : 'Não foi possível preparar a transposição para esta faixa. Reproduzindo no tom original.'
            );
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSignedUrl(null);
          setAudioLoading(false);
          setPitchPreparing(false);
          setIsPlaying(false);
          setAudioError(
            translateSupabaseError(
              err,
              'Não foi possível carregar este áudio.'
            )
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTrack]);

  // Configura e limpa metrônomo
  useEffect(() => {
    const engine = new MetronomeEngine(bpm, (beat) => {
      setActiveBeat(beat);
    });
    metronomeRef.current = engine;

    return () => {
      engine.stop();
      metronomeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    metronomeRef.current?.setBpm(bpm);
  }, [bpm]);

  const handleToggleMetronome = () => {
    const engine = metronomeRef.current;
    if (!engine) return;
    if (metronomeOn) {
      engine.stop();
      setMetronomeOn(false);
      setActiveBeat(0);
    } else {
      engine.setBpm(bpm);
      engine.start();
      setMetronomeOn(true);
    }
  };

  const handleSelectTrack = (trackId: string) => {
    if (trackId === selectedTrackId) return;
    const engine = pitchEngineRef.current;
    const el = audioRef.current;

    const currentPos =
      semitones !== 0 && engine
        ? engine.getCurrentTime()
        : el
          ? el.currentTime
          : 0;

    pendingSeekRef.current = currentPos;
    shouldAutoPlayRef.current = isPlaying;

    engine?.stop(false);
    if (el) {
      el.pause();
    }
    setIsPlaying(false);
    setSelectedTrackId(trackId);
  };

  const handleTogglePlay = async () => {
    if (!signedUrl || !activeTrack) return;
    const engine = pitchEngineRef.current;
    const el = audioRef.current;

    if (semitones !== 0 && engine) {
      if (isPlaying) {
        engine.pause();
      } else {
        try {
          if (engine.getActiveStoragePath() !== activeTrack.storagePath) {
            setPitchPreparing(true);
            await engine.prepareTrack(activeTrack.storagePath, signedUrl);
            setPitchPreparing(false);
          }
          engine.setSemitones(semitones);
          await engine.play(currentTime);
        } catch (err) {
          setPitchPreparing(false);
          setPitchError(
            err instanceof Error
              ? err.message
              : 'Não foi possível reproduzir o áudio transposto.'
          );
        }
      }
      return;
    }

    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        await el.play();
        setIsPlaying(true);
      } catch (err) {
        setAudioError(
          translateSupabaseError(
            err,
            'Não foi possível iniciar a reprodução do áudio.'
          )
        );
      }
    }
  };

  const handleSeek = (nextTime: number) => {
    setCurrentTime(nextTime);
    if (semitones !== 0 && pitchEngineRef.current) {
      pitchEngineRef.current.seek(nextTime);
      return;
    }
    const el = audioRef.current;
    if (el && Number.isFinite(el.duration)) {
      el.currentTime = Math.min(nextTime, el.duration);
    }
  };

  const handleChangeSemitones = async (nextRaw: number) => {
    const next = Math.max(MIN_SEMITONES, Math.min(MAX_SEMITONES, nextRaw));
    if (next === semitones) return;

    const engine = pitchEngineRef.current;
    const el = audioRef.current;
    setPitchError(null);

    // Caso 1: já está no motor transposto e apenas ajusta para outro valor ≠ 0
    if (semitones !== 0 && next !== 0 && engine) {
      setSemitones(next);
      engine.setSemitones(next);
      return;
    }

    // Caso 2: volta para 0 (tom original -> usa <audio> nativo preservando posição)
    if (next === 0) {
      const resumePos = engine ? engine.getCurrentTime() : currentTime;
      const wasPlaying = isPlaying;
      engine?.stop(false);
      setSemitones(0);
      setCurrentTime(resumePos);

      if (el) {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          el.currentTime = Math.min(resumePos, el.duration);
        } else {
          pendingSeekRef.current = resumePos;
        }
        if (wasPlaying) {
          void el.play().then(
            () => setIsPlaying(true),
            () => setIsPlaying(false)
          );
        }
      }
      return;
    }

    // Caso 3: sai de 0 (tom original) para ≠ 0 (ativa AudioWorklet preservando posição)
    if (!engine || !activeTrack || !signedUrl) {
      setSemitones(next);
      return;
    }

    const resumePos = el ? el.currentTime : currentTime;
    const wasPlaying = isPlaying;
    if (el && !el.paused) {
      el.pause();
    }
    setIsPlaying(false);

    try {
      setPitchPreparing(true);
      const buffer = await engine.prepareTrack(activeTrack.storagePath, signedUrl);
      setPitchPreparing(false);

      const safePos = Math.min(resumePos, Math.max(0, buffer.duration - 0.05));
      setSemitones(next);
      engine.setSemitones(next);
      engine.seek(safePos);
      setCurrentTime(safePos);

      if (wasPlaying) {
        await engine.play(safePos);
      }
    } catch (err) {
      setPitchPreparing(false);
      setSemitones(0);
      setPitchError(
        err instanceof Error
          ? err.message
          : 'Não foi possível ativar a transposição neste navegador.'
      );
      if (wasPlaying && el) {
        void el.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false)
        );
      }
    }
  };

  const changeBpm = (delta: number) => {
    setBpm((prev) => Math.max(40, Math.min(220, prev + delta)));
  };

  const topBar = (
    <header className="px-5 lg:px-8 py-3.5 border-b border-outline-variant/40 bg-surface-container-lowest/75 backdrop-blur-md sticky top-0 z-20">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/musicas"
          className="inline-flex items-center gap-2 min-h-11 px-3.5 py-2 rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high border border-outline-variant/40 font-label text-label-md"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar à biblioteca</span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="lg:hidden">
            <ThemeSelector compact />
          </div>
          <Link
            to="/inicio"
            className="inline-flex items-center gap-2 min-h-11 px-3.5 py-2 rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-label text-label-md"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Início</span>
          </Link>
        </div>
      </div>
    </header>
  );

  const lyricsParagraphs = useMemo(() => {
    if (!song?.lyrics) return [];
    return song.lyrics
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);
  }, [song?.lyrics]);

  const effectiveDuration = duration > 0 ? duration : song?.duration_seconds ?? 0;
  const transposedKeyLabel = useMemo(
    () => transposeKey(song?.original_key, semitones),
    [semitones, song?.original_key]
  );

  const isJobRunning =
    latestJob?.status === 'uploading' ||
    latestJob?.status === 'queued' ||
    latestJob?.status === 'processing';

  return (
    <AppShell activeNav="musicas" topSlot={topBar}>
      <main
        ref={mainRef}
        className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-6 flex flex-col gap-6"
      >
        {loadingSong && (
          <section
            aria-busy="true"
            className="bg-surface-container rounded-xl p-6 border border-outline-variant/50 flex items-center gap-4"
          >
            <Loader2 className="w-7 h-7 text-primary animate-spin shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md text-on-surface">
                Carregando música...
              </span>
              <span className="font-body text-body-md text-on-surface-variant">
                Preparando letra e faixas de áudio.
              </span>
            </div>
          </section>
        )}

        {!loadingSong && songError && (
          <section
            role="alert"
            className="bg-surface-container-low rounded-xl p-6 border border-error/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-error shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h1 className="font-title text-title-lg text-on-surface">
                  Não foi possível abrir esta música
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  {songError}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadSong()}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-md"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Tentar novamente</span>
              </button>
              <Link
                to="/musicas"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md bg-surface-container-high text-on-surface font-label text-label-md"
              >
                <span>Voltar à biblioteca</span>
              </Link>
            </div>
          </section>
        )}

        {!loadingSong && song && (
          <>
            {/* Cabeçalho da música */}
            <section data-motion="hero" className="flex items-center gap-4 lg:gap-5">
              <SongArtwork size="lg" title={song.title} />
              <div className="flex flex-col gap-1.5 min-w-0">
                <h1 className="font-headline text-headline-md lg:text-headline-lg text-on-surface text-balance">
                  {song.title}
                </h1>
                {song.artist_or_version && (
                  <p className="font-body text-body-lg text-on-surface-variant">
                    {song.artist_or_version}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-0.5 font-label text-label-sm text-on-surface-variant tabular-nums">
                  {song.original_key && (
                    <span className="font-mono px-2.5 py-0.5 rounded-md bg-surface-container border border-outline-variant/50 text-on-surface">
                      Tom original: {song.original_key}
                    </span>
                  )}
                  {song.bpm && (
                    <span className="font-mono px-2.5 py-0.5 rounded-md bg-surface-container border border-outline-variant/50 text-on-surface">
                      {song.bpm} BPM
                    </span>
                  )}
                  {formatDuration(song.duration_seconds) && (
                    <span className="font-mono">
                      {formatDuration(song.duration_seconds)}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Grid responsivo: Controles à esquerda no desktop, Letra à direita */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Coluna de Controles e Player */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Elemento de áudio nativo usado no tom original (0 st) */}
                <audio
                  ref={audioRef}
                  src={signedUrl ?? undefined}
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    setAudioLoading(false);
                    if (semitonesRef.current === 0) {
                      if (Number.isFinite(el.duration) && el.duration > 0) {
                        setDuration(el.duration);
                      }
                      if (pendingSeekRef.current !== null) {
                        const target = Math.min(
                          pendingSeekRef.current,
                          Number.isFinite(el.duration) ? el.duration : 0
                        );
                        el.currentTime = target;
                        setCurrentTime(target);
                        pendingSeekRef.current = null;
                      }
                      if (shouldAutoPlayRef.current) {
                        shouldAutoPlayRef.current = false;
                        void el.play().then(
                          () => setIsPlaying(true),
                          () => setIsPlaying(false)
                        );
                      }
                    }
                  }}
                  onCanPlay={() => {
                    if (semitonesRef.current === 0) setAudioLoading(false);
                  }}
                  onWaiting={() => {
                    if (semitonesRef.current === 0) setAudioLoading(true);
                  }}
                  onPlaying={() => {
                    if (semitonesRef.current === 0) {
                      setAudioLoading(false);
                      setIsPlaying(true);
                    }
                  }}
                  onPause={() => {
                    if (semitonesRef.current === 0) setIsPlaying(false);
                  }}
                  onTimeUpdate={(e) => {
                    if (semitonesRef.current === 0) {
                      setCurrentTime(e.currentTarget.currentTime);
                    }
                  }}
                  onEnded={() => {
                    if (semitonesRef.current === 0) {
                      setIsPlaying(false);
                      setCurrentTime(0);
                    }
                  }}
                  onError={() => {
                    setAudioLoading(false);
                    setIsPlaying(false);
                    setAudioError(
                      'Não foi possível reproduzir este arquivo de áudio. Tente recarregar a página.'
                    );
                  }}
                />

                {/* Player de Áudio */}
                <section
                  data-motion="item"
                  aria-label="Player de áudio"
                  className="bg-surface-container-low rounded-xl p-5 border border-primary/45 vozes-player-card flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-label text-label-sm text-primary">
                        {isPlaying ? 'Tocando agora' : 'Faixa selecionada'}
                      </span>
                      <span className="font-headline text-headline-sm text-on-surface truncate">
                        {activeTrack
                          ? activeTrack.label
                          : 'Nenhuma faixa enviada'}
                      </span>
                    </div>

                    {activeTrack && (
                      <span className="font-label text-label-sm px-2.5 py-1 rounded-md bg-secondary-container text-on-secondary-container border border-primary/25 shrink-0">
                        {activeTrack.roleLabel}
                      </span>
                    )}
                  </div>

                  {/* Indicador claro do tom ativo no player */}
                  {activeTrack && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-container px-3 py-2 border border-outline-variant/40">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Afinação da reprodução
                      </span>
                      <span className="font-mono text-label-sm text-on-surface tabular-nums">
                        {semitones === 0
                          ? song.original_key
                            ? `${song.original_key} (original)`
                            : 'Tom original'
                          : transposedKeyLabel
                            ? `${transposedKeyLabel} · ${formatSemitoneDelta(semitones)}`
                            : formatSemitoneDelta(semitones)}
                      </span>
                    </div>
                  )}

                  {(audioLoading || pitchPreparing) && (
                    <div
                      role="status"
                      className="flex items-center gap-3 p-3 rounded-md bg-surface-container-high border border-primary/40"
                    >
                      <Loader2
                        className="w-4 h-4 text-primary animate-spin shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-body text-body-md text-on-surface">
                        {pitchPreparing
                          ? 'Preparando áudio para mudança de tom...'
                          : 'Carregando áudio...'}
                      </span>
                    </div>
                  )}

                  {!activeTrack && !audioLoading && (
                    <div
                      role="status"
                      className="flex items-start gap-3 p-3.5 rounded-md bg-surface-container border border-outline-variant"
                    >
                      <VolumeX
                        className="w-5 h-5 text-on-surface-variant shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="font-body text-body-md text-on-surface-variant">
                        Nenhum áudio principal ou guia vocal foi enviado para esta música ainda. Você pode acompanhar a letra e usar o metrônomo abaixo.
                      </p>
                    </div>
                  )}

                  {audioError && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 p-3 rounded-md bg-error-container border border-error/40 text-on-error-container"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="font-body text-body-md">{audioError}</p>
                    </div>
                  )}

                  {/* Barra de progresso e tempos */}
                  <div className="flex flex-col gap-2">
                    <input
                      type="range"
                      min={0}
                      max={effectiveDuration > 0 ? effectiveDuration : 100}
                      step={0.5}
                      value={
                        effectiveDuration > 0
                          ? Math.min(currentTime, effectiveDuration)
                          : 0
                      }
                      disabled={!signedUrl || effectiveDuration <= 0 || pitchPreparing}
                      aria-label="Progresso da faixa"
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      className="w-full accent-primary cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                        {formatDuration(currentTime) ?? '00:00'}
                      </span>
                      <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                        {formatDuration(effectiveDuration) ?? '--:--'}
                      </span>
                    </div>
                  </div>

                  {/* Botão Play/Pause */}
                  <button
                    type="button"
                    disabled={!signedUrl || Boolean(audioError) || pitchPreparing}
                    onClick={() => void handleTogglePlay()}
                    className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container vozes-cta-glow disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                        <span>
                          {activeTrack
                            ? `Tocar ${activeTrack.label.toLowerCase()}`
                            : 'Áudio indisponível'}
                        </span>
                      </>
                    )}
                  </button>
                </section>

                {/* Seletor de Faixa Principal e Guias Vocais */}
                <section
                  data-motion="item"
                  aria-labelledby="vocal-guide-heading"
                  className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 vozes-card flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <h2
                      id="vocal-guide-heading"
                      className="font-title text-title-lg text-on-surface"
                    >
                      Áudio principal e guias vocais
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Alterne entre a faixa principal, voz principal e backing vocals sem perder a posição da música.
                    </p>
                  </div>

                  {isJobRunning && (
                    <div
                      role="status"
                      className="rounded-md bg-surface-container border border-primary/40 p-3.5 flex items-center gap-3"
                    >
                      <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" aria-hidden="true" />
                      <span className="font-body text-body-md text-on-surface">
                        Separação de faixas vocais em processamento pela administração...
                      </span>
                    </div>
                  )}

                  {tracks.length > 0 && (
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                      role="group"
                      aria-label="Seleção de faixa de áudio"
                    >
                      {tracks.map((track) => {
                        const isSelected = track.id === selectedTrackId;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectTrack(track.id)}
                            className={
                              isSelected
                                ? 'flex flex-col items-start gap-1 min-h-14 px-4 py-3 rounded-md bg-primary text-on-primary border border-primary text-left shadow-sm'
                                : 'flex flex-col items-start gap-1 min-h-14 px-4 py-3 rounded-md bg-surface-container text-on-surface border border-outline-variant/70 hover:border-primary/60 text-left'
                            }
                          >
                            <span className="inline-flex items-center gap-1.5 font-label text-label-lg w-full justify-between">
                              <span className="truncate">{track.label}</span>
                              {isSelected && (
                                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                              )}
                            </span>
                            <span
                              className={`font-label text-label-sm ${
                                isSelected ? 'opacity-90' : 'text-on-surface-variant'
                              }`}
                            >
                              {track.roleLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {song.song_guides.length === 0 && !isJobRunning && (
                    <div
                      role="status"
                      className="rounded-md bg-surface-container border border-outline-variant/60 p-4 flex items-start gap-3"
                    >
                      <Info
                        className="w-5 h-5 text-tertiary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="font-body text-body-md text-on-surface-variant">
                        Nenhuma guia vocal separada foi enviada para esta música ainda.
                        {song.main_audio_path
                          ? ' Você pode praticar ouvindo o áudio principal acima.'
                          : ''}
                      </p>
                    </div>
                  )}
                </section>

                {/* Transposição Real (preservando o andamento) + Metrônomo */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  {/* Controle de Transposição Real */}
                  <section
                    data-motion="item"
                    aria-labelledby="key-control-heading"
                    className={`bg-surface-container-low rounded-xl p-5 border vozes-card flex flex-col gap-3.5 ${
                      semitones !== 0 ? 'border-primary/60' : 'border-outline-variant/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
                        <h2
                          id="key-control-heading"
                          className="font-title text-title-md text-on-surface"
                        >
                          Transposição de tom
                        </h2>
                      </div>
                      <span className="font-mono text-label-sm px-2.5 py-0.5 rounded-md bg-secondary-container text-on-secondary-container">
                        −1,5 a +1,5 tom
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={
                          !signedUrl ||
                          pitchPreparing ||
                          semitones <= MIN_SEMITONES
                        }
                        onClick={() => void handleChangeSemitones(semitones - 1)}
                        aria-label="Diminuir meio tom"
                        className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        −
                      </button>

                      <div className="flex flex-col items-center text-center min-w-0">
                        <span className="font-headline text-headline-sm text-on-surface">
                          {semitones === 0
                            ? song.original_key || 'Tom original'
                            : transposedKeyLabel || formatSemitoneDelta(semitones)}
                        </span>
                        <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
                          {formatSemitoneDelta(semitones)}
                        </span>
                        {semitones !== 0 && (
                          <button
                            type="button"
                            disabled={pitchPreparing}
                            onClick={() => void handleChangeSemitones(0)}
                            className="inline-flex items-center gap-1 text-primary hover:underline font-label text-label-sm mt-1"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>
                              Voltar ao original
                              {song.original_key ? ` (${song.original_key})` : ''}
                            </span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={
                          !signedUrl ||
                          pitchPreparing ||
                          semitones >= MAX_SEMITONES
                        }
                        onClick={() => void handleChangeSemitones(semitones + 1)}
                        aria-label="Aumentar meio tom"
                        className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>

                    {pitchError ? (
                      <div
                        role="alert"
                        className="rounded-md bg-error-container p-3 flex items-start gap-2.5 text-on-error-container"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="font-body text-body-md">{pitchError}</p>
                      </div>
                    ) : (
                      <p className="font-body text-label-sm text-on-surface-variant">
                        Ajusta a altura do áudio em passos de meio tom sem acelerar ou desacelerar o andamento.
                      </p>
                    )}
                  </section>

                  {/* Controle de Andamento (Metrônomo funcional via Web Audio API) */}
                  <section
                    data-motion="item"
                    aria-labelledby="tempo-control-heading"
                    className={`bg-surface-container-low rounded-xl p-5 border vozes-card flex flex-col gap-3.5 ${
                      metronomeOn ? 'border-primary/60' : 'border-outline-variant/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        id="tempo-control-heading"
                        className="font-title text-title-md text-on-surface"
                      >
                        Metrônomo
                      </h2>
                      <div className="flex items-center gap-2">
                        {metronomeOn && (
                          <span
                            aria-live="polite"
                            className="font-mono text-mono-md text-tertiary tabular-nums"
                          >
                            Tempo {activeBeat || 1}/4
                          </span>
                        )}
                        <span className="font-mono text-mono-md text-primary tabular-nums">
                          {bpm} BPM
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => changeBpm(-2)}
                        aria-label="Diminuir andamento em 2 BPM"
                        className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm"
                      >
                        −
                      </button>

                      <div className="flex flex-col items-center">
                        <span className="font-body text-body-md text-on-surface-variant">
                          Andamento do clique
                        </span>
                        {song.bpm && bpm !== song.bpm && (
                          <button
                            type="button"
                            onClick={() => setBpm(song.bpm!)}
                            className="inline-flex items-center gap-1 text-primary hover:underline font-label text-label-sm mt-0.5"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>Original ({song.bpm} BPM)</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => changeBpm(2)}
                        aria-label="Aumentar andamento em 2 BPM"
                        className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-pressed={metronomeOn}
                      onClick={handleToggleMetronome}
                      className={
                        metronomeOn
                          ? 'inline-flex items-center justify-center gap-2 min-h-12 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md'
                          : 'inline-flex items-center justify-center gap-2 min-h-12 px-4 py-2 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary/60 font-label text-label-md'
                      }
                    >
                      <Timer className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {metronomeOn
                          ? `Desligar metrônomo (${bpm} BPM)`
                          : 'Ligar metrônomo'}
                      </span>
                    </button>
                  </section>
                </div>
              </div>

              {/* Coluna da Letra */}
              <section
                data-motion="item"
                aria-labelledby="lyrics-heading"
                className="lg:col-span-7 bg-surface-container-low rounded-xl p-5 lg:p-7 border border-outline-variant/50 vozes-card flex flex-col gap-5"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
                  <h2
                    id="lyrics-heading"
                    className="font-headline text-headline-sm text-on-surface"
                  >
                    Letra da música
                  </h2>
                  {semitones !== 0 && transposedKeyLabel && (
                    <span className="font-mono text-label-sm px-2.5 py-0.5 rounded-md bg-secondary-container text-on-secondary-container">
                      Tom atual: {transposedKeyLabel}
                    </span>
                  )}
                </div>

                {lyricsParagraphs.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant">
                    A letra desta música ainda não foi cadastrada pela administração.
                  </p>
                ) : (
                  <div className="flex flex-col gap-5 max-w-prose">
                    {lyricsParagraphs.map((stanza, index) => {
                      const isChorus = /^\[?\s*(refrão|coro)/i.test(stanza);
                      return (
                        <div
                          key={index}
                          className={
                            isChorus
                              ? 'p-4 rounded-lg bg-surface-container border-l-4 border-l-primary border border-outline-variant/40'
                              : ''
                          }
                        >
                          <p className="font-body text-body-lg text-on-surface leading-relaxed whitespace-pre-line">
                            {stanza}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
