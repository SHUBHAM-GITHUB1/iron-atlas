import React, { useMemo, useState } from 'react';
import {
  Play,
  Flame,
  Trophy,
  Dumbbell,
  CalendarCheck2,
  Clock,
  ChevronRight,
  CheckCircle2,
  ArrowUpRight,
  Layers,
  Sparkles,
} from 'lucide-react';
import type {
  ActiveWorkout,
  AppView,
  Exercise,
  MuscleId,
  UserPreferences,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession,
} from '../types';
import { MUSCLE_MAP, PRIMARY_DISPLAY_MUSCLES } from '../data/muscles';
import { BodyMap } from './BodyMap';
import {
  DAY_LABELS_SHORT,
  computeDayMuscleExposure,
  computeMuscleRecovery,
  countDayWorkingSets,
  estimateDayMinutes,
  formatDuration,
  formatVolume,
  getCategoryImage,
  getDayOfWeekIndex,
  getStreakWeeks,
} from '../utils/calculations';

interface DashboardViewProps {
  activePlan: WorkoutPlan;
  exercisesById: Map<string, Exercise>;
  totalExercises: number;
  sessions: WorkoutSession[];
  activeWorkout: ActiveWorkout | null;
  preferences: UserPreferences;
  onStartDay: (day: WorkoutDay) => void;
  onResumeWorkout: () => void;
  onNavigate: (view: AppView, progressTab?: 'strength' | 'body' | 'history' | 'tools') => void;
  onExploreMuscle: (muscle: MuscleId) => void;
  onOpenExercise: (exercise: Exercise) => void;
  onOpenSearch?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activePlan,
  exercisesById,
  totalExercises,
  sessions,
  activeWorkout,
  preferences,
  onStartDay,
  onResumeWorkout,
  onNavigate,
  onExploreMuscle,
  onOpenExercise,
  onOpenSearch,
}) => {
  const todayIdx = getDayOfWeekIndex();
  const [previewSlotIdx, setPreviewSlotIdx] = useState(todayIdx);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId>('chest');

  const previewDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + (previewSlotIdx - todayIdx));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, [previewSlotIdx, todayIdx]);

  const dayById = useMemo(
    () => new Map(activePlan.days.map((d) => [d.id, d])),
    [activePlan.days]
  );

  const selectedSlot = activePlan.schedule[previewSlotIdx];
  const selectedDay = selectedSlot?.dayId ? dayById.get(selectedSlot.dayId) ?? null : null;

  const recovery = useMemo(
    () => computeMuscleRecovery(sessions, exercisesById),
    [sessions, exercisesById]
  );

  const { dayStreak, sessionsThisWeek } = useMemo(
    () => getStreakWeeks(sessions),
    [sessions]
  );

  const weeklyVolumeKg = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    return sessions
      .filter((s) => new Date(s.completedAt).getTime() >= sevenDaysAgo)
      .reduce((sum, s) => sum + s.totalVolumeKg, 0);
  }, [sessions]);

  const totalPRs = useMemo(
    () => sessions.reduce((sum, s) => sum + s.prCount, 0),
    [sessions]
  );

  const completedDayIdsThisWeek = useMemo(() => {
    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - todayIdx);
    const set = new Set<string>();
    sessions.forEach((s) => {
      if (new Date(s.completedAt).getTime() >= startOfWeek.getTime()) {
        set.add(s.dayId);
      }
    });
    return set;
  }, [sessions, todayIdx]);

  const selectedDayExposure = useMemo(() => {
    if (!selectedDay) return { primary: new Set<MuscleId>(), secondary: new Set<MuscleId>() };
    return computeDayMuscleExposure(selectedDay, exercisesById);
  }, [selectedDay, exercisesById]);

  const readyCount = PRIMARY_DISPLAY_MUSCLES.filter(
    (m) => recovery[m].status === 'ready' || recovery[m].status === 'fresh'
  ).length;

  const selMuscleMeta = MUSCLE_MAP[selectedMuscle];
  const selRecovery = recovery[selectedMuscle];
  const recentSessions = useMemo(
    () =>
      [...sessions]
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        .slice(0, 3),
    [sessions]
  );

  const targetDaysCount = activePlan.schedule.filter((s) => s.dayId !== null).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[#0B0D10] shadow-xl">
        <img
          src="/images/hero-gym.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-75"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D10] via-[#0B0D10]/92 to-[#0B0D10]/30" />

        <div className="relative z-10 flex flex-col justify-between gap-5 p-5 sm:p-8 lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6F135]/35 bg-[#C6F135]/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                <Sparkles className="h-3 w-3 shrink-0" /> {activePlan.name}
              </span>
              <span className="rounded-full bg-white/8 px-3 py-1 text-[11px] font-medium text-zinc-300">
                {previewSlotIdx === todayIdx ? 'Today' : DAY_LABELS_SHORT[previewSlotIdx]} ·{' '}
                {previewDate}
              </span>
            </div>

            {selectedDay ? (
              <>
                <div>
                  <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white sm:text-5xl">
                    {selectedDay.name}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-300 sm:text-base">{selectedDay.subtitle}</p>
                </div>

                {/* Muscle chips */}
                <div className="flex flex-wrap gap-1.5">
                  {[...selectedDayExposure.primary].map((m) => (
                    <span
                      key={m}
                      className="rounded-md bg-[#C6F135]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C6F135]"
                    >
                      {MUSCLE_MAP[m].label}
                    </span>
                  ))}
                  {[...selectedDayExposure.secondary].slice(0, 3).map((m) => (
                    <span
                      key={m}
                      className="rounded-md bg-white/8 px-2.5 py-1 text-[11px] font-medium text-zinc-300"
                    >
                      {MUSCLE_MAP[m].label}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Dumbbell className="h-4 w-4 text-[#C6F135]" /> {selectedDay.exercises.length} exercises
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-[#C6F135]" /> {countDayWorkingSets(selectedDay)} working sets
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#C6F135]" /> ~{estimateDayMinutes(selectedDay)} min
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {activeWorkout ? (
                    <button
                      onClick={onResumeWorkout}
                      className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#C6F135] px-6 text-sm font-extrabold uppercase tracking-wide text-[#0B0D10] shadow-lg shadow-[#C6F135]/20 transition hover:bg-[#d4f758] active:scale-[0.98]"
                    >
                      <Play className="h-4 w-4 fill-current" /> Resume {activeWorkout.dayName}
                    </button>
                  ) : (
                    <button
                      onClick={() => onStartDay(selectedDay)}
                      className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#C6F135] px-6 text-sm font-extrabold uppercase tracking-wide text-[#0B0D10] shadow-lg shadow-[#C6F135]/20 transition hover:bg-[#d4f758] active:scale-[0.98]"
                    >
                      <Play className="h-4 w-4 fill-current" /> Start Workout
                    </button>
                  )}
                  <button
                    onClick={() => onNavigate('plans')}
                    className="inline-flex h-12 items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/12"
                  >
                    Edit Split <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide text-white sm:text-5xl">
                    Recovery Day
                  </h1>
                  <p className="mt-1.5 max-w-md text-sm text-zinc-300">
                    Muscles grow while you recover. Hydrate, hit your protein goal, get 8k+ steps,
                    or tap any training day below if you want to lift today.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => {
                      if (activePlan.days[0]) onStartDay(activePlan.days[0]);
                    }}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#C6F135] px-5 text-sm font-bold text-[#0B0D10] transition hover:bg-[#d4f758]"
                  >
                    <Play className="h-4 w-4 fill-current" /> Train {activePlan.days[0]?.name ?? 'Now'}
                  </button>
                  <button
                    onClick={() => onNavigate('progress')}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 px-4 text-sm font-semibold text-white transition hover:bg-white/12"
                  >
                    Check Body Stats
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right compact mini body preview inside hero */}
          {selectedDay && (
            <div className="hidden lg:flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0B0D10]/75 px-5 py-4 backdrop-blur-md">
              <BodyMap
                mode="focus"
                primaryMuscles={[...selectedDayExposure.primary]}
                secondaryMuscles={[...selectedDayExposure.secondary]}
                compact
                compactHeight={132}
                interactive={false}
              />
              <div className="space-y-1.5 text-xs shrink-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Target Map
                </p>
                <p className="flex items-center gap-1.5 text-zinc-200">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#C6F135]" /> Primary ({selectedDayExposure.primary.size})
                </p>
                <p className="flex items-center gap-1.5 text-zinc-400">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Secondary ({selectedDayExposure.secondary.size})
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quick Action Tool Strip */}
      <section className="flex flex-wrap items-center gap-2">
        {[
          { label: 'Plate Calculator', action: () => onNavigate('progress', 'tools') },
          { label: '1RM & Load Chart', action: () => onNavigate('progress', 'tools') },
          { label: 'Macro Planner', action: () => onNavigate('progress', 'tools') },
          { label: `Exercise Demos (${totalExercises})`, action: () => onNavigate('exercises') },
          ...(onOpenSearch ? [{ label: 'Quick Jump (Ctrl+K)', action: onOpenSearch }] : []),
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className="surface-card rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[#C6F135]/60 hover:text-[#C6F135]"
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* 7-Day Weekly Schedule Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            Weekly Split Schedule
          </h2>
          <button
            onClick={() => onNavigate('plans')}
            className="text-xs font-semibold text-[#C6F135] hover:underline"
          >
            Change Plan
          </button>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 snap-x md:grid md:grid-cols-7 md:overflow-visible md:pb-0">
          {activePlan.schedule.map((slot, idx) => {
            const day = slot.dayId ? dayById.get(slot.dayId) : null;
            const isToday = idx === todayIdx;
            const isSelected = idx === previewSlotIdx;
            const isDone = day ? completedDayIdsThisWeek.has(day.id) : false;

            return (
              <button
                key={idx}
                onClick={() => setPreviewSlotIdx(idx)}
                className={`group flex min-w-[96px] shrink-0 snap-start flex-col items-start rounded-2xl border p-2.5 text-left transition sm:p-3 md:min-w-0 ${
                  isSelected
                    ? 'border-[#C6F135] bg-[#C6F135]/10 shadow-sm'
                    : 'surface-card hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isToday ? 'text-[#C6F135]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {DAY_LABELS_SHORT[idx]}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : isToday ? (
                    <span className="h-2 w-2 rounded-full bg-[#C6F135]" />
                  ) : null}
                </div>
                <p className="mt-1.5 w-full truncate text-xs font-bold text-[var(--text-primary)] sm:text-[13px]">
                  {day ? day.name : 'Rest'}
                </p>
                <p className="w-full truncate text-[10px] text-[var(--text-muted)]">
                  {day ? `${day.exercises.length} lifts` : 'Recover'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[var(--text-muted)]">
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">7-Day Volume</span>
            <Dumbbell className="h-4 w-4 shrink-0 text-[#C6F135]" />
          </div>
          <p className="font-mono-num mt-2 truncate text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {formatVolume(weeklyVolumeKg, preferences.unit)}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)] sm:text-[11px]">Total working tonnage</p>
        </div>

        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[var(--text-muted)]">
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">This Week</span>
            <CalendarCheck2 className="h-4 w-4 shrink-0 text-emerald-400" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {sessionsThisWeek}
            <span className="text-sm font-medium text-[var(--text-muted)] sm:text-base"> / {targetDaysCount}</span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[#C6F135] transition-all"
              style={{
                width: `${Math.min(100, (sessionsThisWeek / Math.max(1, targetDaysCount)) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[var(--text-muted)]">
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">Momentum</span>
            <Flame className="h-4 w-4 shrink-0 text-amber-400" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            {dayStreak} <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">sessions</span>
          </p>
          <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)] sm:text-[11px]">Active consistency streak</p>
        </div>

        <div className="surface-card min-w-0 rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-[var(--text-muted)]">
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">
              <span className="sm:hidden">Records</span>
              <span className="hidden sm:inline">Personal Records</span>
            </span>
            <Trophy className="h-4 w-4 shrink-0 text-sky-400" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">{totalPRs}</p>
          <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)] sm:text-[11px]">
            {readyCount}/{PRIMARY_DISPLAY_MUSCLES.length} muscles fresh today
          </p>
        </div>
      </section>

      {/* Main Grid: Muscle Recovery Heatmap + Day Exercise Preview */}
      <section className="grid gap-5 xl:grid-cols-[1.08fr_1fr]">
        {/* Recovery Heatmap Card */}
        <div className="surface-card min-w-0 rounded-3xl p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Muscle Recovery Atlas
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Click any muscle to check readiness & weekly hypertrophy sets
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-400">
              {readyCount} / {PRIMARY_DISPLAY_MUSCLES.length} Ready
            </span>
          </div>

          <div className="grid items-center gap-6 md:grid-cols-[1fr_230px]">
            <BodyMap
              mode="recovery"
              recoveryData={recovery}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={setSelectedMuscle}
              showLegend
            />

            {/* Selected Muscle Detail Inspector */}
            <div className="surface-elevated space-y-4 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {selMuscleMeta.group} Group
                  </p>
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
                    {selMuscleMeta.label}
                  </h3>
                </div>
                <span
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize ${
                    selRecovery.status === 'fatigued'
                      ? 'bg-rose-500/15 text-rose-400'
                      : selRecovery.status === 'recovering'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {selRecovery.status}
                </span>
              </div>

              {/* Readiness Ring-ish Bar */}
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Readiness</span>
                  <span className="font-mono-num font-bold text-[var(--text-primary)]">
                    {selRecovery.recoveryPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${selRecovery.recoveryPct}%`,
                      backgroundColor:
                        selRecovery.status === 'fatigued'
                          ? '#F43F5E'
                          : selRecovery.status === 'recovering'
                          ? '#F59E0B'
                          : '#22C55E',
                    }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {selRecovery.hoursSince === null
                    ? 'Not trained in current log'
                    : selRecovery.hoursSince < 24
                    ? `Last hit ${Math.round(selRecovery.hoursSince)}h ago`
                    : `Last hit ${Math.round(selRecovery.hoursSince / 24)}d ago`}
                </p>
              </div>

              {/* Weekly Volume Landmark Bar */}
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">7-Day Sets</span>
                  <span className="font-mono-num font-bold text-[#C6F135]">
                    {selRecovery.weeklySets} / {selMuscleMeta.mavMin}–{selMuscleMeta.mavMax}
                  </span>
                </div>
                <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  {/* Optimal MAV zone highlight */}
                  <div
                    className="absolute top-0 bottom-0 bg-[#C6F135]/20"
                    style={{
                      left: `${(selMuscleMeta.mavMin / selMuscleMeta.mrv) * 100}%`,
                      width: `${((selMuscleMeta.mavMax - selMuscleMeta.mavMin) / selMuscleMeta.mrv) * 100}%`,
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0 left-0 rounded-full bg-[#C6F135] transition-all"
                    style={{
                      width: `${Math.min(100, (selRecovery.weeklySets / selMuscleMeta.mrv) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[9px] font-mono-num text-[var(--text-muted)]">
                  <span>0</span>
                  <span>MEV {selMuscleMeta.mev}</span>
                  <span>MRV {selMuscleMeta.mrv}</span>
                </div>
              </div>

              <button
                onClick={() => onExploreMuscle(selectedMuscle)}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-strong)] transition hover:border-[#C6F135] hover:text-[#C6F135]"
              >
                View {selMuscleMeta.label} Lifts <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Day Preview + Recent Sessions */}
        <div className="flex min-w-0 flex-col gap-5">
          {/* Workout Lineup Preview */}
          <div className="surface-card flex-1 rounded-3xl p-5 sm:p-6">
            <div className="mb-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                  {selectedDay ? `${selectedDay.name} Lineup` : 'Next Training Session'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Tap any movement for form cues & muscle diagram
                </p>
              </div>
              {selectedDay && (
                <button
                  onClick={() => onStartDay(selectedDay)}
                  className="rounded-lg bg-[#C6F135]/15 px-3 py-1.5 text-xs font-bold text-[#C6F135] transition hover:bg-[#C6F135] hover:text-[#0B0D10]"
                >
                  Start
                </button>
              )}
            </div>

            {selectedDay ? (
              <div className="space-y-2">
                {selectedDay.exercises.map((pe, idx) => {
                  const ex = exercisesById.get(pe.exerciseId);
                  if (!ex) return null;
                  const working = pe.setTypes.filter((t) => t !== 'warmup').length;
                  return (
                    <button
                      key={pe.id}
                      onClick={() => onOpenExercise(ex)}
                      className="surface-elevated flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:border-[#C6F135]/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-xs font-bold text-[#C6F135]">
                          {pe.supersetGroup ? pe.supersetGroup : idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                            {ex.name}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {ex.equipment} · {ex.primaryMuscles.map((m) => MUSCLE_MAP[m].shortLabel).join(', ')}
                          </p>
                        </div>
                      </div>
                      <div className="ml-2 shrink-0 text-right">
                        <p className="font-mono-num text-xs font-bold text-[var(--text-primary)]">
                          {working} × {pe.repRange}
                        </p>
                        <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          RIR {pe.targetRir} · {pe.restSeconds}s
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="surface-elevated flex flex-col items-center justify-center rounded-2xl py-10 text-center">
                <p className="text-sm font-semibold text-[var(--text-primary)]">Scheduled Rest Day</p>
                <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                  Click any workout day on the weekly strip above to preview or start a lift early.
                </p>
              </div>
            )}
          </div>

          {/* Recent Workouts */}
          <div className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Recent Sessions
              </h3>
              <button
                onClick={() => onNavigate('progress')}
                className="text-xs font-semibold text-[#C6F135] hover:underline"
              >
                Full History
              </button>
            </div>
            {recentSessions.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                No logged workouts yet. Start today&apos;s session to begin tracking!
              </p>
            ) : (
              <div className="space-y-2">
                {recentSessions.map((s) => (
                  <div
                    key={s.id}
                    className="surface-elevated flex items-center justify-between gap-3 rounded-xl p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={getCategoryImage(s.category)}
                        alt=""
                        className="h-10 w-12 shrink-0 rounded-lg object-cover sm:h-11 sm:w-14"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                            {s.dayName}
                          </p>
                          {s.prCount > 0 && (
                            <span className="rounded bg-[#C6F135]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#C6F135]">
                              {s.prCount} PR
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {new Date(s.completedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          · {formatDuration(s.durationSeconds)} · {s.workingSets} sets
                        </p>
                      </div>
                    </div>
                    <p className="font-mono-num shrink-0 text-xs font-bold text-[var(--text-primary)]">
                      {formatVolume(s.totalVolumeKg, preferences.unit)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
