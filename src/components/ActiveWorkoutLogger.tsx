import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Plus,
  Minus,
  Trash2,
  Scale,
  Info,
  ArrowLeftRight,
  Trophy,
  Pause,
  Play,
  SkipForward,
  ChevronDown,
  X,
  Timer,
  Flame,
  Copy,
  StickyNote,
  ArrowRight,
} from 'lucide-react';
import type {
  ActiveWorkout,
  Exercise,
  LoggedSet,
  MuscleId,
  SetType,
  UserPreferences,
  WorkoutSession,
} from '../types';
import { MUSCLE_MAP } from '../data/muscles';
import { BodyMap } from './BodyMap';
import { ExerciseFormDemo } from './ExerciseFormDemo';
import { PlateCalculator } from './PlateCalculatorModal';
import {
  displayWeight,
  estimate1RM,
  formatClock,
  formatDuration,
  formatVolume,
  formatWeight,
  getBestExercise1RM,
  getLastExercisePerformance,
  inputToKg,
} from '../utils/calculations';

interface ActiveWorkoutLoggerProps {
  workout: ActiveWorkout;
  exercises: Exercise[];
  exercisesById: Map<string, Exercise>;
  sessions: WorkoutSession[];
  preferences: UserPreferences;
  restTotal: number;
  restRemaining: number;
  restPaused: boolean;
  onStartRest: (seconds: number) => void;
  onAdjustRest: (deltaSeconds: number) => void;
  onToggleRestPause: () => void;
  onSkipRest: () => void;
  onChange: (next: ActiveWorkout) => void;
  onMinimize: () => void;
  onDiscard: () => void;
  onComplete: (completedSession: WorkoutSession) => void;
  onOpenExerciseGuide: (exercise: Exercise) => void;
  onNotify?: (message: string, tone?: 'accent' | 'pr' | 'info') => void;
}

const SET_TYPE_CYCLE: SetType[] = ['working', 'warmup', 'drop', 'failure'];

function setTypeBadge(type: SetType, workingIdx: number) {
  switch (type) {
    case 'warmup':
      return { label: 'W', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
    case 'drop':
      return { label: 'D', cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30' };
    case 'failure':
      return { label: 'F', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
    default:
      return { label: String(workingIdx), cls: 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]' };
  }
}

export const ActiveWorkoutLogger: React.FC<ActiveWorkoutLoggerProps> = ({
  workout,
  exercises,
  exercisesById,
  sessions,
  preferences,
  restTotal,
  restRemaining,
  restPaused,
  onStartRest,
  onAdjustRest,
  onToggleRestPause,
  onSkipRest,
  onChange,
  onMinimize,
  onDiscard,
  onComplete,
  onOpenExerciseGuide,
  onNotify,
}) => {
  const [elapsedSec, setElapsedSec] = useState(
    Math.max(0, Math.floor((Date.now() - new Date(workout.startedAt).getTime()) / 1000))
  );
  const [plateModalWeight, setPlateModalWeight] = useState<number | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (plateModalWeight !== null) setPlateModalWeight(null);
        else if (swapOpen) setSwapOpen(false);
        else if (confirmDiscard) setConfirmDiscard(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [plateModalWeight, swapOpen, confirmDiscard]);

  // Elapsed workout timer (wall-clock based)
  useEffect(() => {
    if (summarySession) return;
    const t = setInterval(() => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(workout.startedAt).getTime()) / 1000))
      );
    }, 1000);
    return () => clearInterval(t);
  }, [workout.startedAt, summarySession]);

  const activeIdx = Math.min(workout.currentExerciseIndex, Math.max(0, workout.exercises.length - 1));
  const currentLog = workout.exercises[activeIdx];
  const currentEx = currentLog ? exercisesById.get(currentLog.exerciseId) : null;

  const lastPerf = useMemo(
    () => (currentLog ? getLastExercisePerformance(currentLog.exerciseId, sessions) : null),
    [currentLog, sessions]
  );

  const prevBest1RM = useMemo(
    () => (currentLog ? getBestExercise1RM(currentLog.exerciseId, sessions) : 0),
    [currentLog, sessions]
  );

  const { totalSets, doneSets, totalVolumeKg, prCount } = useMemo(() => {
    let t = 0;
    let d = 0;
    let vol = 0;
    let prs = 0;
    for (const le of workout.exercises) {
      for (const s of le.sets) {
        t += 1;
        if (s.completed) {
          d += 1;
          if (s.type !== 'warmup') {
            vol += s.weightKg * s.reps;
            if (s.isPR) prs += 1;
          }
        }
      }
    }
    return { totalSets: t, doneSets: d, totalVolumeKg: vol, prCount: prs };
  }, [workout.exercises]);

  const swapAlternatives = useMemo(() => {
    if (!currentEx) return [];
    return exercises.filter(
      (ex) =>
        ex.id !== currentEx.id &&
        ex.primaryMuscles.some((m) => currentEx.primaryMuscles.includes(m))
    );
  }, [exercises, currentEx]);

  const updateSet = (exIdx: number, setId: string, patch: Partial<LoggedSet>) => {
    const nextExercises = workout.exercises.map((le, idx) => {
      if (idx !== exIdx) return le;
      return {
        ...le,
        sets: le.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
      };
    });
    onChange({ ...workout, exercises: nextExercises });
  };

  const toggleSetComplete = (exIdx: number, setObj: LoggedSet) => {
    const completing = !setObj.completed;
    let isPR = false;
    const le = workout.exercises[exIdx];
    const exBest = getBestExercise1RM(le.exerciseId, sessions);
    // Compare against running best across already-completed sets in this session to avoid double-counting PRs
    const inSessionBest = le.sets.reduce((max, s) => {
      if (s.id === setObj.id || !s.completed || s.type === 'warmup') return max;
      return Math.max(max, estimate1RM(s.weightKg, s.reps));
    }, 0);
    const baseline = Math.max(exBest, inSessionBest);

    if (completing && setObj.type !== 'warmup' && setObj.weightKg > 0 && setObj.reps > 0) {
      const est = estimate1RM(setObj.weightKg, setObj.reps);
      if (exBest > 0 && est > baseline + 0.25) {
        isPR = true;
        const exName = exercisesById.get(le.exerciseId)?.name ?? 'New PR';
        onNotify?.(`New PR on ${exName}! (${formatWeight(est, preferences.unit)} est. 1RM)`, 'pr');
      }
    }

    updateSet(exIdx, setObj.id, { completed: completing, isPR });

    if (completing) {
      const rest = le.restSeconds ?? preferences.defaultRestSeconds;
      onStartRest(rest);
    }
  };

  const addSet = (exIdx: number) => {
    const le = workout.exercises[exIdx];
    const last = le.sets[le.sets.length - 1];
    const newSet: LoggedSet = {
      id: `ls-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type: 'working',
      weightKg: last?.weightKg ?? 0,
      reps: last?.reps ?? 10,
      rir: last?.rir ?? 1,
      completed: false,
    };
    const next = workout.exercises.map((e, i) =>
      i === exIdx ? { ...e, sets: [...e.sets, newSet] } : e
    );
    onChange({ ...workout, exercises: next });
  };

  const removeSet = (exIdx: number, setId: string) => {
    const le = workout.exercises[exIdx];
    if (le.sets.length <= 1) return;
    const next = workout.exercises.map((e, i) =>
      i === exIdx ? { ...e, sets: e.sets.filter((s) => s.id !== setId) } : e
    );
    onChange({ ...workout, exercises: next });
  };

  const handleCopyAllPrevious = () => {
    if (!lastPerf || !currentLog) return;
    const nextExercises = workout.exercises.map((le, idx) => {
      if (idx !== activeIdx) return le;
      return {
        ...le,
        sets: le.sets.map((s, sIdx) => {
          const prev = lastPerf.sets[sIdx];
          if (s.completed || !prev) return s;
          return { ...s, weightKg: prev.weightKg, reps: prev.reps };
        }),
      };
    });
    onChange({ ...workout, exercises: nextExercises });
    onNotify?.('Copied previous session targets', 'info');
  };

  const handleUpdateExerciseNote = (note: string) => {
    const nextExercises = workout.exercises.map((le, idx) =>
      idx === activeIdx ? { ...le, notes: note } : le
    );
    onChange({ ...workout, exercises: nextExercises });
  };

  const nudgeWeight = (exIdx: number, s: LoggedSet, deltaDisplay: number) => {
    const curr = displayWeight(s.weightKg, preferences.unit, 1);
    const next = Math.max(0, curr + deltaDisplay);
    updateSet(exIdx, s.id, { weightKg: inputToKg(next, preferences.unit) });
  };

  const handleSwapExercise = (newExerciseId: string) => {
    const alt = exercisesById.get(newExerciseId);
    const next = workout.exercises.map((e, i) =>
      i === activeIdx
        ? {
            ...e,
            exerciseId: newExerciseId,
            targetRepRange: alt?.defaultRepRange ?? e.targetRepRange,
            restSeconds: alt?.defaultRestSeconds ?? e.restSeconds,
          }
        : e
    );
    onChange({ ...workout, exercises: next });
    setSwapOpen(false);
  };

  const handleFinish = () => {
    const completedAt = new Date().toISOString();
    let workingSets = 0;
    let vol = 0;
    let prs = 0;
    for (const le of workout.exercises) {
      for (const s of le.sets) {
        if (s.completed && s.type !== 'warmup') {
          workingSets += 1;
          vol += s.weightKg * s.reps;
          if (s.isPR) prs += 1;
        }
      }
    }
    const session: WorkoutSession = {
      id: `sess-${Date.now()}`,
      planId: workout.planId,
      planName: workout.planName,
      dayId: workout.dayId,
      dayName: workout.dayName,
      category: workout.category,
      startedAt: workout.startedAt,
      completedAt,
      durationSeconds: Math.max(60, elapsedSec),
      exercises: workout.exercises.filter((e) => e.sets.some((s) => s.completed)),
      totalVolumeKg: Math.round(vol),
      workingSets,
      prCount: prs,
    };
    onSkipRest();
    setSummarySession(session);
  };

  // POST-WORKOUT CELEBRATION SUMMARY
  if (summarySession) {
    const primaryHit = new Set<MuscleId>();
    const secondaryHit = new Set<MuscleId>();
    summarySession.exercises.forEach((le) => {
      const ex = exercisesById.get(le.exerciseId);
      if (!ex) return;
      ex.primaryMuscles.forEach((m) => primaryHit.add(m));
      ex.secondaryMuscles.forEach((m) => {
        if (!primaryHit.has(m)) secondaryHit.add(m);
      });
    });

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)]/95 p-3 backdrop-blur-md sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Workout session summary"
          className="surface-card max-h-[92dvh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-3xl p-5 text-center shadow-2xl sm:space-y-6 sm:p-8"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#C6F135] text-[#0B0D10] shadow-lg shadow-[#C6F135]/25">
            <Trophy className="h-8 w-8" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#C6F135]">
              Session Complete
            </p>
            <h2 className="font-display mt-1 text-4xl font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
              {summarySession.dayName} Crushed
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Every rep logged and added to your hypertrophy atlas.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="surface-elevated rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Duration</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[var(--text-primary)]">
                {formatDuration(summarySession.durationSeconds)}
              </p>
            </div>
            <div className="surface-elevated rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Volume</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[#C6F135]">
                {formatVolume(summarySession.totalVolumeKg, preferences.unit)}
              </p>
            </div>
            <div className="surface-elevated rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Work Sets</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[var(--text-primary)]">
                {summarySession.workingSets}
              </p>
            </div>
            <div className="surface-elevated rounded-2xl p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">New PRs</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-amber-400">
                {summarySession.prCount}
              </p>
            </div>
          </div>

          <div className="surface-elevated rounded-2xl py-4">
            <BodyMap
              mode="focus"
              primaryMuscles={[...primaryHit]}
              secondaryMuscles={[...secondaryHit]}
              interactive={false}
              showLegend
            />
          </div>

          <button
            onClick={() => onComplete(summarySession)}
            className="h-12 w-full rounded-xl bg-[#C6F135] text-sm font-extrabold uppercase tracking-wide text-[#0B0D10] hover:bg-[#d3f759]"
          >
            Save & Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const progressPct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset =
    restTotal > 0 ? Math.max(0, ringCirc * (1 - restRemaining / restTotal)) : ringCirc;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--bg-canvas)]">
      {/* Top Focus Header */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              onClick={onMinimize}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Minimize workout"
              aria-label="Minimize workout"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-display truncate text-lg font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-2xl">
                  {workout.dayName}
                </h2>
                <span className="font-mono-num flex shrink-0 items-center gap-1 rounded-full bg-[#C6F135]/15 px-2 py-0.5 text-[10px] font-bold text-[#C6F135] sm:px-2.5 sm:text-[11px]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#C6F135]" />
                  {formatClock(elapsedSec)}
                </span>
              </div>
              <p className="truncate text-[10px] text-[var(--text-muted)] font-mono-num sm:text-[11px]">
                {doneSets}/{totalSets} sets · {formatVolume(totalVolumeKg, preferences.unit)}
                {prCount > 0 ? ` · ${prCount} PR` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => {
                const firstWeight = currentLog?.sets.find((s) => s.weightKg > 0)?.weightKg;
                setPlateModalWeight(
                  firstWeight ? displayWeight(firstWeight, preferences.unit, 1) : preferences.unit === 'kg' ? 80 : 185
                );
              }}
              className="surface-elevated inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[#C6F135] sm:px-3"
              aria-label="Open plate calculator"
            >
              <Scale className="h-4 w-4 text-[#C6F135]" />
              <span className="hidden sm:inline">Plates</span>
            </button>
            <button
              onClick={() => setConfirmDiscard(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-rose-400 hover:bg-rose-500/10 sm:w-auto sm:px-3 sm:text-xs sm:font-semibold"
              aria-label="Discard workout"
              title="Discard workout"
            >
              <Trash2 className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Cancel</span>
            </button>
            <button
              onClick={handleFinish}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#C6F135] px-3 text-xs font-extrabold uppercase text-[#0B0D10] hover:bg-[#d3f759] sm:px-4"
            >
              Finish
            </button>
          </div>
        </div>
        {/* Progress bar */}
        <div className="mx-auto mt-2.5 h-1.5 max-w-5xl overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full bg-[#C6F135] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Logger Content */}
      <main className="flex-1 overflow-y-auto px-3 py-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
        <div className="mx-auto max-w-5xl space-y-4 sm:space-y-5">
          {/* Exercise Jump Pills — single horizontal scroll row on mobile/tablet */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 snap-x lg:flex-wrap lg:overflow-visible">
            {workout.exercises.map((le, idx) => {
              const ex = exercisesById.get(le.exerciseId);
              const allDone = le.sets.every((s) => s.completed);
              const active = idx === activeIdx;
              return (
                <button
                  key={le.id}
                  onClick={() => onChange({ ...workout, currentExerciseIndex: idx })}
                  className={`flex shrink-0 snap-start items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#C6F135] bg-[#C6F135]/12 text-[#C6F135]'
                      : allDone
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'surface-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {allDone ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <span className="font-mono-num text-[10px] opacity-75">{idx + 1}</span>
                  )}
                  <span className="whitespace-nowrap">{ex?.name ?? 'Exercise'}</span>
                  {le.supersetGroup && (
                    <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-extrabold text-amber-400">
                      {le.supersetGroup}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Empty Workout Guard */}
          {!currentLog && (
            <div className="surface-card space-y-3 rounded-3xl p-8 text-center">
              <p className="font-display text-2xl font-bold uppercase text-[var(--text-primary)]">
                No Exercises in This Day
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Add exercises to this day inside Plans, then start again.
              </p>
              <button
                onClick={onDiscard}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#C6F135] px-5 text-xs font-bold text-[#0B0D10]"
              >
                Close Session
              </button>
            </div>
          )}

          {/* Active Exercise Card */}
          {currentLog && currentEx && (
            <div className="surface-card overflow-hidden rounded-3xl">
              {/* Exercise Info Strip */}
              <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="hidden h-24 w-[84px] shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] p-1.5 sm:flex">
                    <BodyMap
                      mode="focus"
                      primaryMuscles={currentEx.primaryMuscles}
                      secondaryMuscles={currentEx.secondaryMuscles}
                      compact
                      compactHeight={80}
                      interactive={false}
                      showBack={!currentEx.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'back')}
                      showFront={currentEx.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'back')}
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#C6F135]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C6F135]">
                        {currentEx.equipment}
                      </span>
                      {currentLog.supersetGroup && (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                          Superset {currentLog.supersetGroup}
                        </span>
                      )}
                      <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                        {currentLog.targetRepRange ?? currentEx.defaultRepRange} reps · RIR{' '}
                        {currentLog.targetRir ?? 1}
                      </span>
                      <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                        Tempo {currentEx.tempo}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-3xl">
                      {currentEx.name}
                    </h3>
                    {prevBest1RM > 0 && (
                      <p className="text-xs text-[var(--text-muted)]">
                        Best Est. 1RM:{' '}
                        <span className="font-mono-num font-bold text-[#C6F135]">
                          {formatWeight(prevBest1RM, preferences.unit)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => setShowInlineForm((v) => !v)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition sm:h-10 sm:px-3.5 ${
                      showInlineForm
                        ? 'bg-[#C6F135] text-[#0B0D10]'
                        : 'surface-elevated text-[var(--text-primary)] hover:border-[#C6F135]'
                    }`}
                  >
                    <Play className={`h-3.5 w-3.5 ${showInlineForm ? 'fill-current' : 'text-[#C6F135]'}`} />
                    {showInlineForm ? 'Hide Demo' : 'Watch Form'}
                  </button>
                  <button
                    onClick={() => onOpenExerciseGuide(currentEx)}
                    className="surface-elevated inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[#C6F135] sm:h-10 sm:px-3.5"
                  >
                    <Info className="h-4 w-4 text-[#C6F135]" /> Cues
                  </button>
                  <button
                    onClick={() => setSwapOpen(true)}
                    className="surface-elevated inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[#C6F135] sm:h-10 sm:px-3.5"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-amber-400" /> Swap
                  </button>
                </div>
              </div>

              {/* Expandable Live Animated Form Demo right on the gym floor! */}
              <AnimatePresence initial={false}>
                {showInlineForm && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden border-b border-[var(--border-subtle)] bg-[#090C10]"
                  >
                    <div className="p-4">
                      <ExerciseFormDemo exercise={currentEx} compact />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pro Tip + Quick Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[#C6F135]/5 px-5 py-2.5 text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-2 min-w-0">
                  <Flame className="h-3.5 w-3.5 shrink-0 text-[#C6F135]" />
                  <span className="truncate">{currentLog.notes || currentEx.proTip}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {lastPerf && (
                    <button
                      onClick={handleCopyAllPrevious}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[#C6F135] hover:bg-[#C6F135]/15"
                    >
                      <Copy className="h-3 w-3" /> Fill Last
                    </button>
                  )}
                  <button
                    onClick={() => setShowNoteInput((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <StickyNote className="h-3 w-3" /> Note
                  </button>
                </div>
              </div>

              {showNoteInput && (
                <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-5 py-2.5">
                  <input
                    value={currentLog.notes ?? ''}
                    onChange={(e) => handleUpdateExerciseNote(e.target.value)}
                    placeholder="Add gym note (e.g. seat pin #4, wider grip felt great)..."
                    className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                  />
                </div>
              )}

              {/* Sets Table — stacked two-row cards on <640px, crisp table on sm+ */}
              <div className="p-3 sm:p-5">
                <div className="mb-2 hidden items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:grid sm:grid-cols-[52px_1fr_112px_86px_68px_56px_36px]">
                  <span>Set</span>
                  <span>Previous</span>
                  <span className="text-center">{preferences.unit}</span>
                  <span className="text-center">Reps</span>
                  <span className="text-center">RIR</span>
                  <span className="text-center">Done</span>
                  <span />
                </div>

                <div className="space-y-2.5 sm:space-y-2">
                  {(() => {
                    let workingCounter = 0;
                    return currentLog.sets.map((s, sIdx) => {
                      if (s.type !== 'warmup') workingCounter++;
                      const badge = setTypeBadge(s.type, workingCounter);
                      const prevSet = lastPerf?.sets[sIdx];
                      const shownWeight = displayWeight(s.weightKg, preferences.unit, 1);

                      return (
                        <div
                          key={s.id}
                          className={`rounded-2xl border p-2.5 transition sm:grid sm:grid-cols-[52px_1fr_112px_86px_68px_56px_36px] sm:items-center sm:gap-2 sm:p-2 ${
                            s.completed
                              ? 'border-[#C6F135]/40 bg-[#C6F135]/8'
                              : 'surface-elevated'
                          }`}
                        >
                          {/* Mobile top strip: Badge + Previous + Delete */}
                          <div className="mb-2 flex items-center justify-between gap-2 sm:contents">
                            <div className="flex min-w-0 items-center gap-2 sm:contents">
                              <button
                                onClick={() => {
                                  const nextType =
                                    SET_TYPE_CYCLE[(SET_TYPE_CYCLE.indexOf(s.type) + 1) % SET_TYPE_CYCLE.length];
                                  updateSet(activeIdx, s.id, { type: nextType });
                                }}
                                title="Tap to switch Working / Warm-up / Drop / Failure"
                                aria-label={`Set ${badge.label}, tap to change set type`}
                                className={`font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold transition sm:h-10 sm:w-10 ${badge.cls}`}
                              >
                                {badge.label}
                              </button>

                              <div className="min-w-0">
                                {prevSet ? (
                                  <button
                                    onClick={() =>
                                      updateSet(activeIdx, s.id, {
                                        weightKg: prevSet.weightKg,
                                        reps: prevSet.reps,
                                      })
                                    }
                                    title="Tap to copy previous session numbers"
                                    className="font-mono-num truncate text-left text-xs text-[var(--text-secondary)] hover:text-[#C6F135]"
                                  >
                                    <span className="text-[10px] font-sans uppercase text-[var(--text-muted)] sm:hidden">Prev: </span>
                                    {formatWeight(prevSet.weightKg, preferences.unit, false)} × {prevSet.reps}
                                  </button>
                                ) : (
                                  <span className="text-xs text-[var(--text-muted)]">
                                    <span className="text-[10px] uppercase sm:hidden">No previous</span>
                                    <span className="hidden sm:inline">—</span>
                                  </span>
                                )}
                                {s.isPR && s.completed && (
                                  <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-400">
                                    <Trophy className="h-2.5 w-2.5" /> PR
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Delete button visible on mobile too */}
                            <button
                              onClick={() => removeSet(activeIdx, s.id)}
                              disabled={currentLog.sets.length <= 1}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-rose-400 disabled:opacity-25 sm:hidden"
                              aria-label="Delete set"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Controls grid: 4 roomy columns on mobile, flattened via sm:contents on desktop */}
                          <div className="grid grid-cols-[1fr_1fr_58px_48px] items-end gap-2 sm:contents">
                            <div className="min-w-0">
                              <span className="mb-1 block text-center text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:hidden">
                                {preferences.unit}
                              </span>
                              <div className="relative flex items-center">
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step={preferences.unit === 'kg' ? 2.5 : 5}
                                  value={shownWeight === 0 ? '' : shownWeight}
                                  placeholder="0"
                                  aria-label={`Set ${sIdx + 1} weight in ${preferences.unit}`}
                                  onChange={(e) =>
                                    updateSet(activeIdx, s.id, {
                                      weightKg: inputToKg(Number(e.target.value), preferences.unit),
                                    })
                                  }
                                  className="font-mono-num h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 text-center text-base font-bold text-[var(--text-primary)] outline-none focus:border-[#C6F135] sm:pr-6"
                                />
                                <div className="hidden sm:flex flex-col absolute right-1 gap-0.5">
                                  <button
                                    onClick={() => nudgeWeight(activeIdx, s, preferences.unit === 'kg' ? 2.5 : 5)}
                                    className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] hover:text-[#C6F135]"
                                    aria-label={`Increase weight by ${preferences.unit === 'kg' ? '2.5' : '5'}`}
                                  >
                                    +
                                  </button>
                                  <button
                                    onClick={() => nudgeWeight(activeIdx, s, preferences.unit === 'kg' ? -2.5 : -5)}
                                    className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] hover:text-[#C6F135]"
                                    aria-label={`Decrease weight by ${preferences.unit === 'kg' ? '2.5' : '5'}`}
                                  >
                                    −
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="min-w-0">
                              <span className="mb-1 block text-center text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:hidden">
                                Reps
                              </span>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                value={s.reps === 0 ? '' : s.reps}
                                placeholder="0"
                                aria-label={`Set ${sIdx + 1} reps`}
                                onChange={(e) =>
                                  updateSet(activeIdx, s.id, { reps: Math.max(0, Math.round(Number(e.target.value))) })
                                }
                                className="font-mono-num h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center text-base font-bold text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                              />
                            </div>

                            <div className="min-w-0">
                              <span className="mb-1 block text-center text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:hidden">
                                RIR
                              </span>
                              <select
                                value={s.rir ?? 1}
                                aria-label={`Set ${sIdx + 1} reps in reserve`}
                                onChange={(e) => updateSet(activeIdx, s.id, { rir: Number(e.target.value) })}
                                className="font-mono-num h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-0 text-center text-sm font-bold leading-[44px] text-[var(--text-primary)] outline-none focus:border-[#C6F135] [text-align-last:center]"
                              >
                                {[0, 1, 2, 3, 4].map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <button
                              onClick={() => toggleSetComplete(activeIdx, s)}
                              aria-label={s.completed ? 'Mark set incomplete' : 'Complete set'}
                              className={`flex h-11 w-full items-center justify-center rounded-xl transition active:scale-95 ${
                                s.completed
                                  ? 'bg-[#C6F135] text-[#0B0D10] shadow-md shadow-[#C6F135]/20'
                                  : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[#C6F135] hover:text-[#C6F135]'
                              }`}
                            >
                              <Check className="h-5 w-5 shrink-0 stroke-[3]" color={s.completed ? '#0B0D10' : 'currentColor'} />
                            </button>
                          </div>

                          {/* Desktop remove set */}
                          <button
                            onClick={() => removeSet(activeIdx, s.id)}
                            disabled={currentLog.sets.length <= 1}
                            className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-rose-400 disabled:opacity-25 sm:flex"
                            title="Delete set"
                            aria-label="Delete set"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* Smart Next Exercise Nudge once all sets in current exercise are done */}
                <AnimatePresence>
                  {currentLog.sets.every((s) => s.completed) && activeIdx < workout.exercises.length - 1 && (
                    <motion.button
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      onClick={() => onChange({ ...workout, currentExerciseIndex: activeIdx + 1 })}
                      className="mt-4 flex w-full items-center justify-between rounded-2xl border border-[#C6F135]/40 bg-[#C6F135]/12 px-4 py-3 text-left text-xs font-bold text-[#C6F135] transition hover:bg-[#C6F135]/20"
                    >
                      <span>
                        All sets complete! Up next:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {exercisesById.get(workout.exercises[activeIdx + 1].exerciseId)?.name}
                        </strong>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Add Set + Quick Rest Trigger */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={() => addSet(activeIdx)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] px-4 text-xs font-bold text-[#C6F135] hover:border-[#C6F135] hover:bg-[#C6F135]/10"
                  >
                    <Plus className="h-4 w-4" /> Add Set
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">Manual rest:</span>
                    {[60, 90, 120, 180].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => onStartRest(sec)}
                        className="font-mono-num rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[#C6F135]"
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Next / Prev Exercise Footer Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              disabled={activeIdx <= 0}
              onClick={() => onChange({ ...workout, currentExerciseIndex: activeIdx - 1 })}
              className="surface-card h-11 rounded-xl px-5 text-xs font-bold text-[var(--text-primary)] disabled:opacity-35"
            >
              ← Previous Exercise
            </button>
            {activeIdx < workout.exercises.length - 1 ? (
              <button
                onClick={() => onChange({ ...workout, currentExerciseIndex: activeIdx + 1 })}
                className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-5 text-xs font-bold text-[#C6F135] hover:border-[#C6F135]"
              >
                Next Exercise →
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="h-11 rounded-xl bg-[#C6F135] px-6 text-xs font-extrabold uppercase text-[#0B0D10]"
              >
                Complete Workout
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Floating Circular Rest Timer Bar */}
      <AnimatePresence>
        {restRemaining > 0 && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[94%] max-w-md -translate-x-1/2 rounded-2xl border border-[#C6F135]/40 bg-[var(--bg-surface)]/95 px-3 py-2.5 shadow-2xl backdrop-blur-lg sm:px-4 sm:py-3"
          >
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="relative h-12 w-12 shrink-0 sm:h-14 sm:w-14">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--border-strong)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-300 linear"
                  />
                </svg>
                <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[var(--text-primary)] sm:text-xs">
                  {formatClock(restRemaining)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#C6F135]">
                  <Timer className="h-3 w-3 shrink-0" /> Rest Timer
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)] sm:text-xs">
                  {restPaused ? 'Paused' : 'Next set starts shortly'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                onClick={() => onAdjustRest(-15)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                title="-15s"
                aria-label="Subtract 15 seconds"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onAdjustRest(15)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                title="+15s"
                aria-label="Add 15 seconds"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onToggleRestPause}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[#C6F135] hover:bg-[var(--bg-hover)]"
                aria-label={restPaused ? 'Resume rest timer' : 'Pause rest timer'}
              >
                {restPaused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={onSkipRest}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C6F135] text-[#0B0D10]"
                title="Skip rest"
                aria-label="Skip rest timer"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Plate Calculator Modal */}
      {plateModalWeight !== null && (
        <PlateCalculator
          initialWeight={plateModalWeight}
          unit={preferences.unit}
          barWeightKg={preferences.barWeightKg}
          onClose={() => setPlateModalWeight(null)}
        />
      )}

      {/* Swap Exercise Modal */}
      {swapOpen && currentEx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSwapOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Swap exercise"
            className="surface-card flex max-h-[85dvh] w-full max-w-md flex-col space-y-3 rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                  Swap Exercise
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Equipment taken? Pick an alternative hitting the same muscles.
                </p>
              </div>
              <button
                onClick={() => setSwapOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                aria-label="Close swap dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {swapAlternatives.map((alt) => (
                <button
                  key={alt.id}
                  onClick={() => handleSwapExercise(alt.id)}
                  className="surface-elevated flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition hover:border-[#C6F135]"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{alt.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{alt.equipment} · {alt.tier}-Tier</p>
                  </div>
                  <ArrowLeftRight className="h-4 w-4 text-[#C6F135]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Discard Confirmation */}
      {confirmDiscard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Discard workout"
            className="surface-card w-full max-w-sm space-y-4 rounded-2xl p-5 text-center shadow-2xl"
          >
            <h3 className="font-display text-2xl font-bold uppercase text-[var(--text-primary)]">
              Discard Workout?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Sets logged in this session won&apos;t be saved to your history.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDiscard(false)}
                className="surface-elevated h-10 flex-1 rounded-xl text-xs font-bold text-[var(--text-primary)]"
              >
                Keep Lifting
              </button>
              <button
                onClick={onDiscard}
                className="h-10 flex-1 rounded-xl bg-rose-500 text-xs font-bold text-white"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
