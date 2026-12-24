import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Clock,
  Plus,
  Dumbbell,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import type { Exercise, WorkoutDay, WorkoutSession } from '../types';
import { MUSCLE_MAP } from '../data/muscles';
import { BodyMap } from './BodyMap';
import { ExerciseFormDemo } from './ExerciseFormDemo';
import {
  displayWeight,
  formatWeight,
  getBestExercise1RM,
  getExerciseHistory,
} from '../utils/calculations';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  allExercises: Exercise[];
  sessions: WorkoutSession[];
  activePlanDays: WorkoutDay[];
  unit: 'kg' | 'lbs';
  onClose: () => void;
  onAddToDay: (dayId: string, exerciseId: string) => void;
  onSelectExercise: (ex: Exercise) => void;
}

const TEMPO_LABELS = ['Lower', 'Pause', 'Lift', 'Hold'];

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  allExercises,
  sessions,
  activePlanDays,
  unit,
  onClose,
  onAddToDay,
  onSelectExercise,
}) => {
  const [selectedDayId, setSelectedDayId] = useState(activePlanDays[0]?.id ?? '');
  const [addedFlash, setAddedFlash] = useState(false);

  const history = useMemo(
    () =>
      getExerciseHistory(exercise.id, sessions).map((h) => ({
        ...h,
        e1rm: displayWeight(h.best1RMKg, unit, 1),
      })),
    [exercise.id, sessions, unit]
  );

  const best1RM = useMemo(
    () => getBestExercise1RM(exercise.id, sessions),
    [exercise.id, sessions]
  );

  const alternatives = useMemo(
    () =>
      allExercises
        .filter(
          (ex) =>
            ex.id !== exercise.id &&
            ex.primaryMuscles.some((m) => exercise.primaryMuscles.includes(m))
        )
        .slice(0, 4),
    [allExercises, exercise]
  );

  const tempoParts = exercise.tempo.split('-');

  const showFront =
    exercise.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'back') ||
    exercise.secondaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'back');
  const showBack =
    exercise.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'front') ||
    exercise.secondaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'front');

  const handleAdd = () => {
    if (!selectedDayId) return;
    onAddToDay(selectedDayId, exercise.id);
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1800);
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={exercise.name}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="surface-card flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#C6F135] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B0D10]">
                {exercise.tier}-Tier Hypertrophy
              </span>
              <span className="rounded-md border border-[var(--border-strong)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {exercise.equipment}
              </span>
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                {exercise.difficulty}
              </span>
            </div>
            <h2 className="font-display mt-1.5 text-2xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-3xl">
              {exercise.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close exercise guide"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-[300px_1fr] sm:p-6">
          {/* Left: Visual Anatomical Muscle Map */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="surface-elevated overflow-hidden rounded-2xl p-3.5 sm:p-4">
              <BodyMap
                mode="focus"
                primaryMuscles={exercise.primaryMuscles}
                secondaryMuscles={exercise.secondaryMuscles}
                showFront={showFront || !showBack}
                showBack={showBack || !showFront}
                showLegend
              />
              <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="w-16 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Primary
                  </span>
                  {exercise.primaryMuscles.map((m) => (
                    <span
                      key={m}
                      className="rounded-md bg-[#C6F135]/15 px-2 py-0.5 font-semibold text-[#C6F135]"
                    >
                      {MUSCLE_MAP[m].label}
                    </span>
                  ))}
                </div>
                {exercise.secondaryMuscles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="w-16 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Secondary
                    </span>
                    {exercise.secondaryMuscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-amber-500/15 px-2 py-0.5 font-medium text-amber-400"
                      >
                        {MUSCLE_MAP[m].label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Add to Workout Day */}
            {activePlanDays.length > 0 && (
              <div className="surface-elevated rounded-xl p-3.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Add to Active Plan
                </label>
                <div className="mt-2 flex gap-2">
                  <select
                    value={selectedDayId}
                    onChange={(e) => setSelectedDayId(e.target.value)}
                    className="h-9 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                  >
                    {activePlanDays.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAdd}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#C6F135] px-3 text-xs font-bold text-[#0B0D10] transition hover:bg-[#d3f759]"
                  >
                    {addedFlash ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Added
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" /> Add
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Form Animation, Cues, Tempo, Chart, Alternatives */}
          <div className="min-w-0 space-y-5">
            {/* Prominent Interactive Animated How-to-Perform Guide */}
            <ExerciseFormDemo exercise={exercise} />

            {/* Programming Specs Row */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="surface-elevated min-w-0 rounded-xl p-2.5 sm:p-3">
                <span className="flex items-center gap-1 truncate text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:text-[10px]">
                  <Dumbbell className="h-3 w-3 shrink-0" /> Target Reps
                </span>
                <p className="font-mono-num mt-1 truncate text-sm font-bold text-[var(--text-primary)] sm:text-lg">
                  {exercise.defaultRepRange}
                </p>
              </div>
              <div className="surface-elevated min-w-0 rounded-xl p-2.5 sm:p-3">
                <span className="flex items-center gap-1 truncate text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:text-[10px]">
                  <Clock className="h-3 w-3 shrink-0" /> Rest Time
                </span>
                <p className="font-mono-num mt-1 truncate text-sm font-bold text-[var(--text-primary)] sm:text-lg">
                  {exercise.defaultRestSeconds}s
                </p>
              </div>
              <div className="surface-elevated min-w-0 rounded-xl p-2.5 sm:p-3">
                <span className="flex items-center gap-1 truncate text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:text-[10px]">
                  <TrendingUp className="h-3 w-3 shrink-0" /> Best 1RM
                </span>
                <p className="font-mono-num mt-1 truncate text-sm font-bold text-[#C6F135] sm:text-lg">
                  {best1RM > 0 ? formatWeight(best1RM, unit) : '—'}
                </p>
              </div>
            </div>

            {/* Visual Tempo Breakdown */}
            <div className="surface-elevated rounded-xl p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recommended Rep Tempo
                </span>
                <span className="font-mono-num text-xs font-bold text-[#C6F135]">{exercise.tempo}</span>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {tempoParts.map((sec, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-2 text-center"
                  >
                    <p className="font-mono-num text-base font-bold text-[var(--text-primary)]">{sec}s</p>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {TEMPO_LABELS[idx]}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Step-by-Step Cues */}
            <div>
              <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                <CheckCircle2 className="h-4 w-4 text-[#C6F135]" /> Step-by-Step Execution
              </h4>
              <ol className="space-y-2">
                {exercise.cues.map((cue, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-sm text-[var(--text-secondary)]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C6F135]/15 font-mono-num text-[11px] font-bold text-[#C6F135]">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{cue}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Mistakes & Pro Tip */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5">
                <h5 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> Avoid These Mistakes
                </h5>
                <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {exercise.mistakes.map((m, idx) => (
                    <li key={idx}>• {m}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#C6F135]/25 bg-[#C6F135]/5 p-3.5">
                <h5 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                  <Sparkles className="h-3.5 w-3.5" /> Pro Hypertrophy Tip
                </h5>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{exercise.proTip}</p>
              </div>
            </div>

            {/* Mini Progression Chart */}
            {history.length >= 2 && (
              <div className="surface-elevated rounded-xl p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Estimated 1RM Trend ({unit})
                  </span>
                  <span className="text-[11px] text-[#C6F135]">
                    {history.length} sessions logged
                  </span>
                </div>
                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={history}>
                      <defs>
                        <linearGradient id="modal1rm" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C6F135" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#C6F135" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="dateLabel" tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={['dataMin - 4', 'dataMax + 4']} tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: 10,
                          fontSize: 12,
                          color: 'var(--text-primary)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="e1rm"
                        name={`Est. 1RM (${unit})`}
                        stroke="var(--accent)"
                        strokeWidth={2.5}
                        fill="url(#modal1rm)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Alternatives */}
            {alternatives.length > 0 && (
              <div>
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Smart Swap Alternatives
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {alternatives.map((alt) => (
                    <button
                      key={alt.id}
                      onClick={() => onSelectExercise(alt)}
                      className="surface-elevated flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:border-[#C6F135]/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{alt.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{alt.equipment}</p>
                      </div>
                      <span className="ml-2 shrink-0 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[#C6F135]">
                        {alt.tier}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
