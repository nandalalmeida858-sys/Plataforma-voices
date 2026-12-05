import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Play,
  RotateCcw,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { MetronomeEngine, ReferenceTonePlayer } from '../lib/audioEngine';
import { useVozesEntrance } from '../lib/useVozesMotion';

interface ReferenceNote {
  id: string;
  label: string;
  shortLabel: string;
  frequencyHz: number;
}

const REFERENCE_NOTES: ReferenceNote[] = [
  { id: 'C4', label: 'Dó (C4)', shortLabel: 'Dó', frequencyHz: 261.63 },
  { id: 'D4', label: 'Ré (D4)', shortLabel: 'Ré', frequencyHz: 293.66 },
  { id: 'E4', label: 'Mi (E4)', shortLabel: 'Mi', frequencyHz: 329.63 },
  { id: 'F4', label: 'Fá (F4)', shortLabel: 'Fá', frequencyHz: 349.23 },
  { id: 'G4', label: 'Sol (G4)', shortLabel: 'Sol', frequencyHz: 392.0 },
  { id: 'A4', label: 'Lá (A4)', shortLabel: 'Lá', frequencyHz: 440.0 },
];

const WARMUP_STEPS = [
  {
    title: 'Respiração calma',
    duration: '1 a 2 min',
    instruction:
      'Inspire devagar pelo nariz contando até 4, sem levantar os ombros, e solte o ar suavemente pela boca como um sopro contínuo.',
  },
  {
    title: 'Soltura e hidratação',
    duration: '1 min',
    instruction:
      'Gire os ombros suavemente para trás, solte o maxilar e beba alguns goles de água em temperatura ambiente antes de começar a cantar.',
  },
  {
    title: 'Vibração leve e vogal suave',
    duration: '2 min',
    instruction:
      'Faça uma vibração suave de lábios ou cante um “Mmmm” leve em altura confortável, sem forçar o volume. Se sentir cansaço na voz, pare e descanse.',
  },
];

export function TrainingsPage() {
  const mainRef = useRef<HTMLElement | null>(null);
  useVozesEntrance(mainRef, []);

  // 1. Percepção de notas
  const tonePlayerRef = useRef<ReferenceTonePlayer | null>(null);
  const [selectedNote, setSelectedNote] = useState<ReferenceNote>(
    REFERENCE_NOTES[0]
  );
  const [notePlaying, setNotePlaying] = useState(false);

  // 2. Pulso com metrônomo
  const metronomeRef = useRef<MetronomeEngine | null>(null);
  const [trainingBpm, setTrainingBpm] = useState(72);
  const [pulseRunning, setPulseRunning] = useState(false);
  const [activeBeat, setActiveBeat] = useState(0);

  // 3. Aquecimento gentil
  const [careActive, setCareActive] = useState(false);
  const [careStepIndex, setCareStepIndex] = useState(0);

  useEffect(() => {
    tonePlayerRef.current = new ReferenceTonePlayer();
    metronomeRef.current = new MetronomeEngine(72, (beat) => {
      setActiveBeat(beat);
    });

    return () => {
      tonePlayerRef.current?.stop();
      metronomeRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    metronomeRef.current?.setBpm(trainingBpm);
  }, [trainingBpm]);

  const handleSelectNote = (note: ReferenceNote) => {
    setSelectedNote(note);
    if (notePlaying) {
      tonePlayerRef.current?.play(note.frequencyHz, 5, () => {
        setNotePlaying(false);
      });
    }
  };

  const handleToggleNote = () => {
    if (!tonePlayerRef.current) return;
    if (notePlaying) {
      tonePlayerRef.current.stop();
      setNotePlaying(false);
    } else {
      setNotePlaying(true);
      tonePlayerRef.current.play(selectedNote.frequencyHz, 5, () => {
        setNotePlaying(false);
      });
    }
  };

  const handleTogglePulse = () => {
    if (!metronomeRef.current) return;
    if (pulseRunning) {
      metronomeRef.current.stop();
      setPulseRunning(false);
      setActiveBeat(0);
    } else {
      metronomeRef.current.setBpm(trainingBpm);
      metronomeRef.current.start();
      setPulseRunning(true);
    }
  };

  const currentWarmupStep = WARMUP_STEPS[careStepIndex];

  return (
    <AppShell activeNav="treinos">
      <main
        ref={mainRef}
        className="w-full max-w-6xl mx-auto px-5 lg:px-8 py-5 lg:py-8 flex flex-col gap-6"
      >
        <section data-motion="hero" className="flex flex-col gap-1.5">
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            Treinos vocais
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
            Exercícios curtos para praticar percepção, pulso e aquecimento gentil antes de cantar, independentes das músicas cadastradas.
          </p>
        </section>

        {/* Cartões separados: Afinação, Ritmo e tempo, Cuidado vocal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* Cartão 1: Afinação */}
          <article
            data-motion="item"
            className={`h-full bg-surface-container-low rounded-xl p-5 border flex flex-col justify-between gap-5 vozes-card ${
              notePlaying ? 'border-primary/70 vozes-player-card' : 'border-outline-variant/50'
            }`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md px-3 py-1 rounded-md bg-secondary-container text-on-secondary-container">
                  Afinação
                </span>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  4 min
                </span>
              </div>

              <h2 className="font-headline text-headline-sm text-on-surface">
                Percepção de notas
              </h2>

              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Escolha uma nota de referência, ouça com atenção, respire com calma e sustente a vogal “A” tentando igualar a altura do som.
              </p>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="group"
                aria-label="Notas de referência"
              >
                {REFERENCE_NOTES.map((note) => {
                  const selected = note.id === selectedNote.id;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectNote(note)}
                      className={
                        selected
                          ? 'min-h-10 px-2 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm shadow-sm'
                          : 'min-h-10 px-2 py-1.5 rounded-md bg-surface-container text-on-surface hover:border-primary/60 border border-outline-variant/60 font-label text-label-sm'
                      }
                    >
                      {note.shortLabel}
                    </button>
                  );
                })}
              </div>

              {notePlaying && (
                <div
                  role="status"
                  className="rounded-md bg-surface-container p-3 border border-primary/50 flex items-start gap-2.5 animate-vozes-enter"
                >
                  <Volume2
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-primary">
                      Nota tocando: {selectedNote.label}
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Cante “Aaaa” de forma leve e estável por 5 segundos.
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleNote}
              className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-5 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg"
            >
              {notePlaying ? (
                <>
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Parar nota</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Ouvir {selectedNote.label}</span>
                </>
              )}
            </button>
          </article>

          {/* Cartão 2: Ritmo e tempo */}
          <article
            data-motion="item"
            className={`h-full bg-surface-container-low rounded-xl p-5 border flex flex-col justify-between gap-5 vozes-card ${
              pulseRunning ? 'border-primary/70 vozes-player-card' : 'border-outline-variant/50'
            }`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md px-3 py-1 rounded-md bg-secondary-container text-on-secondary-container">
                  Ritmo e tempo
                </span>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  3 min
                </span>
              </div>

              <h2 className="font-headline text-headline-sm text-on-surface">
                Pulso com metrônomo
              </h2>

              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Acompanhe as batidas batendo palmas suaves ou contando “1, 2, 3, 4” em voz alta mantendo o ritmo constante sem acelerar.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {[60, 72, 80, 100].map((val) => {
                  const active = trainingBpm === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTrainingBpm(val)}
                      className={
                        active
                          ? 'min-h-9 px-3 py-1 rounded-md bg-primary text-on-primary font-mono text-label-sm tabular-nums shadow-sm'
                          : 'min-h-9 px-3 py-1 rounded-md bg-surface-container text-on-surface border border-outline-variant/60 hover:border-primary font-mono text-label-sm tabular-nums'
                      }
                    >
                      {val} BPM
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setTrainingBpm((prev) => Math.max(40, prev - 2))
                  }
                  aria-label="Diminuir BPM"
                  className="w-11 h-11 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm"
                >
                  −
                </button>
                <div className="flex flex-col items-center">
                  <span className="font-mono text-mono-md text-on-surface tabular-nums">
                    {trainingBpm} BPM
                  </span>
                  {pulseRunning && (
                    <span className="font-mono text-label-sm text-tertiary tabular-nums">
                      Tempo {activeBeat || 1} de 4
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTrainingBpm((prev) => Math.min(200, prev + 2))
                  }
                  aria-label="Aumentar BPM"
                  className="w-11 h-11 rounded-md bg-surface-container text-on-surface border border-outline-variant hover:border-primary font-headline text-headline-sm"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              aria-pressed={pulseRunning}
              onClick={handleTogglePulse}
              className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-5 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg"
            >
              <Timer className="w-5 h-5" aria-hidden="true" />
              <span>
                {pulseRunning
                  ? `Parar pulso (${trainingBpm} BPM)`
                  : `Iniciar pulso (${trainingBpm} BPM)`}
              </span>
            </button>
          </article>

          {/* Cartão 3: Cuidado vocal */}
          <article
            data-motion="item"
            className={`h-full bg-surface-container-low rounded-xl p-5 border flex flex-col justify-between gap-5 vozes-card ${
              careActive ? 'border-tertiary/70' : 'border-outline-variant/50'
            }`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md px-3 py-1 rounded-md bg-tertiary-container text-on-tertiary-container">
                  Cuidado vocal
                </span>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  5 min
                </span>
              </div>

              <h2 className="font-headline text-headline-sm text-on-surface">
                Aquecimento gentil
              </h2>

              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Orientações simples de conforto antes de ensaiar: hidrate-se, relaxe os ombros e comece em volume suave. Se sentir cansaço na voz, descanse.
              </p>

              {careActive && (
                <div className="rounded-md bg-surface-container p-3.5 border border-tertiary/50 flex flex-col gap-2 animate-vozes-enter">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-tertiary">
                      Passo {careStepIndex + 1} de {WARMUP_STEPS.length}
                    </span>
                    <span className="font-mono text-label-sm text-on-surface-variant">
                      {currentWarmupStep.duration}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-on-surface">
                    {currentWarmupStep.title}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {currentWarmupStep.instruction}
                  </p>
                </div>
              )}
            </div>

            {!careActive ? (
              <button
                type="button"
                onClick={() => {
                  setCareStepIndex(0);
                  setCareActive(true);
                }}
                className="inline-flex items-center justify-center gap-2 min-h-12 w-full px-5 py-3 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-lg"
              >
                <HeartHandshake className="w-5 h-5" aria-hidden="true" />
                <span>Começar orientações</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={careStepIndex === 0}
                  onClick={() =>
                    setCareStepIndex((prev) => Math.max(0, prev - 1))
                  }
                  aria-label="Passo anterior"
                  className="inline-flex items-center justify-center min-h-12 px-3 rounded-md bg-surface-container text-on-surface border border-outline-variant disabled:opacity-40"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>

                {careStepIndex < WARMUP_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCareStepIndex((prev) => prev + 1)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-12 flex-1 px-4 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg"
                  >
                    <span>Próximo passo</span>
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCareActive(false);
                      setCareStepIndex(0);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-12 flex-1 px-4 py-3 rounded-md bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary font-label text-label-lg"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Concluir</span>
                  </button>
                )}
              </div>
            )}
          </article>
        </div>
      </main>
    </AppShell>
  );
}
