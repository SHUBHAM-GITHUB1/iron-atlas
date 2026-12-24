import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  Check,
  Search,
  X,
  Info,
  Copy,
  Sparkles,
  Calendar,
} from 'lucide-react';
import type {
  DayCategory,
  Exercise,
  PlannedExercise,
  SetType,
  WorkoutDay,
  WorkoutPlan,
} from '../types';
import { MUSCLE_MAP, PRIMARY_DISPLAY_MUSCLES } from '../data/muscles';
import { PLAN_TEMPLATES } from '../data/plans';
import { BodyMap } from './BodyMap';
import {
  DAY_LABELS_SHORT,
  computePlanWeeklyVolume,
  countDayWorkingSets,
  estimateDayMinutes,
  getCategoryImage,
} from '../utils/calculations';

interface PlansViewProps {
  activePlan: WorkoutPlan;
  exercises: Exercise[];
  exercisesById: Map<string, Exercise>;
  onUpdatePlan: (plan: WorkoutPlan) => void;
  onActivateTemplate: (template: WorkoutPlan) => void;
  onStartDay: (day: WorkoutDay) => void;
  onOpenExercise: (exercise: Exercise) => void;
  onNotify?: (message: string, tone?: 'accent' | 'pr' | 'info') => void;
}

export const PlansView: React.FC<PlansViewProps> = ({
  activePlan,
  exercises,
  exercisesById,
  onUpdatePlan,
  onActivateTemplate,
  onStartDay,
  onOpenExercise,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'editor' | 'library'>('editor');
  const [selectedDayId, setSelectedDayId] = useState<string>(activePlan.days[0]?.id ?? '');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerMuscle, setPickerMuscle] = useState<string>('all');
  const [newDayModal, setNewDayModal] = useState(false);
  const [newDayName, setNewDayName] = useState('');
  const [newDaySubtitle, setNewDaySubtitle] = useState('');
  const [newDayCat, setNewDayCat] = useState<DayCategory>('push');

  React.useEffect(() => {
    if (!pickerOpen && !newDayModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setNewDayModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen, newDayModal]);

  const currentDay =
    activePlan.days.find((d) => d.id === selectedDayId) ?? activePlan.days[0] ?? null;

  const weeklyVolume = useMemo(
    () => computePlanWeeklyVolume(activePlan, exercisesById),
    [activePlan, exercisesById]
  );

  const filteredPickerExercises = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (pickerMuscle !== 'all' && !ex.primaryMuscles.includes(pickerMuscle as never)) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => MUSCLE_MAP[m].label.toLowerCase().includes(q))
      );
    });
  }, [exercises, pickerQuery, pickerMuscle]);

  const mutateDay = (dayId: string, updater: (d: WorkoutDay) => WorkoutDay) => {
    onUpdatePlan({
      ...activePlan,
      days: activePlan.days.map((d) => (d.id === dayId ? updater(d) : d)),
    });
  };

  const addExerciseToDay = (exerciseId: string) => {
    if (!currentDay) return;
    const ex = exercisesById.get(exerciseId);
    if (!ex) return;
    const item: PlannedExercise = {
      id: `pe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId,
      sets: 3,
      setTypes: ['working', 'working', 'working'],
      repRange: ex.defaultRepRange,
      targetRir: 1,
      restSeconds: ex.defaultRestSeconds,
    };
    mutateDay(currentDay.id, (d) => ({ ...d, exercises: [...d.exercises, item] }));
    setPickerOpen(false);
    setPickerQuery('');
  };

  const updatePlannedExercise = (peId: string, patch: Partial<PlannedExercise>) => {
    if (!currentDay) return;
    mutateDay(currentDay.id, (d) => ({
      ...d,
      exercises: d.exercises.map((pe) => (pe.id === peId ? { ...pe, ...patch } : pe)),
    }));
  };

  const adjustWorkingSets = (pe: PlannedExercise, delta: number) => {
    const warmups = pe.setTypes.filter((t) => t === 'warmup');
    const workings = pe.setTypes.filter((t) => t !== 'warmup');
    const nextWorkingCount = Math.max(1, Math.min(8, workings.length + delta));
    const nextTypes: SetType[] = [
      ...warmups,
      ...Array.from({ length: nextWorkingCount }, (_, i) => workings[i] ?? 'working'),
    ];
    updatePlannedExercise(pe.id, { sets: nextTypes.length, setTypes: nextTypes });
  };

  const adjustWarmups = (pe: PlannedExercise, delta: number) => {
    const warmups = pe.setTypes.filter((t) => t === 'warmup');
    const workings = pe.setTypes.filter((t) => t !== 'warmup');
    const nextWarmups = Math.max(0, Math.min(4, warmups.length + delta));
    const nextTypes: SetType[] = [
      ...Array.from({ length: nextWarmups }, () => 'warmup' as SetType),
      ...workings,
    ];
    updatePlannedExercise(pe.id, { sets: nextTypes.length, setTypes: nextTypes });
  };

  const moveExercise = (peId: string, dir: -1 | 1) => {
    if (!currentDay) return;
    mutateDay(currentDay.id, (d) => {
      const idx = d.exercises.findIndex((p) => p.id === peId);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= d.exercises.length) return d;
      const copy = [...d.exercises];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return { ...d, exercises: copy };
    });
  };

  const removeExercise = (peId: string) => {
    if (!currentDay) return;
    mutateDay(currentDay.id, (d) => ({
      ...d,
      exercises: d.exercises.filter((p) => p.id !== peId),
    }));
  };

  const handleAddNewDay = () => {
    if (!newDayName.trim()) return;
    const id = `day-${Date.now()}`;
    const newDay: WorkoutDay = {
      id,
      name: newDayName.trim(),
      subtitle: newDaySubtitle.trim() || 'Custom Training Focus',
      category: newDayCat,
      exercises: [],
    };
    onUpdatePlan({ ...activePlan, days: [...activePlan.days, newDay] });
    setSelectedDayId(id);
    setNewDayModal(false);
    setNewDayName('');
    setNewDaySubtitle('');
  };

  const handleDuplicateDay = (day: WorkoutDay) => {
    const id = `day-${Date.now()}`;
    const clone: WorkoutDay = {
      ...structuredClone(day),
      id,
      name: `${day.name} Copy`,
    };
    onUpdatePlan({ ...activePlan, days: [...activePlan.days, clone] });
    setSelectedDayId(id);
    onNotify?.(`Duplicated ${day.name}`, 'accent');
  };

  const handleDeleteDay = (dayId: string) => {
    if (activePlan.days.length <= 1) return;
    const nextDays = activePlan.days.filter((d) => d.id !== dayId);
    const nextSchedule = activePlan.schedule.map((s) =>
      s.dayId === dayId ? { ...s, dayId: null } : s
    );
    onUpdatePlan({
      ...activePlan,
      days: nextDays,
      daysPerWeek: nextSchedule.filter((s) => s.dayId !== null).length,
      schedule: nextSchedule,
    });
    if (selectedDayId === dayId) setSelectedDayId(nextDays[0].id);
  };

  const handleCreateBlank = () => {
    const dayId = `blank-day-${Date.now()}`;
    const blank: WorkoutPlan = {
      id: `custom-${Date.now()}`,
      name: 'My Custom Split',
      description: 'Custom bodybuilding program built from scratch.',
      level: 'Intermediate',
      daysPerWeek: 3,
      goal: 'Hypertrophy',
      days: [
        {
          id: dayId,
          name: 'Day 1 — Push',
          subtitle: 'Chest, Shoulders & Triceps',
          category: 'push',
          exercises: [],
        },
      ],
      schedule: [
        { dayOfWeek: 0, dayId },
        { dayOfWeek: 1, dayId: null },
        { dayOfWeek: 2, dayId: null },
        { dayOfWeek: 3, dayId: null },
        { dayOfWeek: 4, dayId: null },
        { dayOfWeek: 5, dayId: null },
        { dayOfWeek: 6, dayId: null },
      ],
    };
    onUpdatePlan(blank);
    setSelectedDayId(dayId);
    setSubTab('editor');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C6F135]">
            Split Architect
          </p>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-4xl">
            Workout Plans & Builder
          </h1>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            onClick={() => setSubTab('editor')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              subTab === 'editor'
                ? 'bg-[#C6F135] text-[#0B0D10]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            My Active Split
          </button>
          <button
            onClick={() => setSubTab('library')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              subTab === 'library'
                ? 'bg-[#C6F135] text-[#0B0D10]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Split Library ({PLAN_TEMPLATES.length})
          </button>
        </div>
      </div>

      {subTab === 'library' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-secondary)]">
              Pick a science-based bodybuilding split — activate in one click, then customize any exercise or set count.
            </p>
            <button
              onClick={handleCreateBlank}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--text-primary)] transition hover:border-[#C6F135]"
            >
              <Plus className="h-4 w-4" /> Blank Custom Plan
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {PLAN_TEMPLATES.map((tpl) => {
              const isActive = activePlan.id === tpl.id;
              const coverImg =
                tpl.id === 'ppl-6'
                  ? '/images/split-push.jpg'
                  : tpl.id === 'upper-lower-4'
                  ? '/images/split-arms.jpg'
                  : tpl.id === 'bro-split-5'
                  ? '/images/split-pull.jpg'
                  : tpl.id === 'arnold-6'
                  ? '/images/split-legs.jpg'
                  : '/images/hero-gym.jpg';

              return (
                <div
                  key={tpl.id}
                  className={`surface-card flex flex-col overflow-hidden rounded-3xl transition ${
                    isActive ? 'ring-2 ring-[#C6F135]' : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="relative h-36 overflow-hidden">
                    <img src={coverImg} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/40 to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="rounded-md bg-[#0B0D10]/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C6F135] backdrop-blur">
                        {tpl.daysPerWeek} Days / Wk
                      </span>
                      <span className="rounded-md bg-[#0B0D10]/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur">
                        {tpl.level}
                      </span>
                    </div>
                    {isActive && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-[#C6F135] px-2 py-0.5 text-[10px] font-bold text-[#0B0D10]">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    )}
                    <h3 className="font-display absolute bottom-3 left-4 text-2xl font-extrabold uppercase tracking-wide text-white">
                      {tpl.name}
                    </h3>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {tpl.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tpl.days.map((d) => (
                        <span
                          key={d.id}
                          className="rounded-md bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-semibold text-[var(--text-secondary)]"
                        >
                          {d.name}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex gap-2 pt-4">
                      <button
                        onClick={() => {
                          onActivateTemplate(tpl);
                          setSelectedDayId(tpl.days[0]?.id ?? '');
                          setSubTab('editor');
                        }}
                        className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                          isActive
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                            : 'bg-[#C6F135] text-[#0B0D10] hover:bg-[#d3f759]'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Sparkles className="h-3.5 w-3.5" /> Edit Active
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Activate Split
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          {/* Left: Editable Plan & Days */}
          <div className="min-w-0 space-y-5">
            {/* Active Plan Title Bar */}
            <div className="surface-card rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <input
                    value={activePlan.name}
                    onChange={(e) => onUpdatePlan({ ...activePlan, name: e.target.value })}
                    className="font-display w-full bg-transparent text-2xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] outline-none focus:text-[#C6F135]"
                  />
                  <p className="text-xs text-[var(--text-muted)]">
                    {activePlan.days.length} workouts · {activePlan.schedule.filter((s) => s.dayId).length} days/week scheduled · edits auto-save
                  </p>
                </div>
                <button
                  onClick={() => setNewDayModal(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--text-primary)] border border-[var(--border-strong)] transition hover:border-[#C6F135]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Day
                </button>
              </div>

              {/* Weekly Day Assignment Matrix */}
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Calendar className="h-3 w-3" /> Weekly Assignment (Mon–Sun)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {activePlan.schedule.map((slot, idx) => (
                    <div key={idx} className="surface-elevated rounded-xl p-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        {DAY_LABELS_SHORT[idx]}
                      </span>
                      <select
                        value={slot.dayId ?? ''}
                        onChange={(e) => {
                          const val = e.target.value || null;
                          const nextSchedule = activePlan.schedule.map((s, i) =>
                            i === idx ? { ...s, dayId: val } : s
                          );
                          onUpdatePlan({
                            ...activePlan,
                            schedule: nextSchedule,
                            daysPerWeek: nextSchedule.filter((s) => s.dayId !== null).length,
                          });
                        }}
                        className="mt-1 w-full rounded-lg bg-[var(--bg-surface)] px-1.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] outline-none border border-[var(--border-subtle)] focus:border-[#C6F135]"
                      >
                        <option value="">Rest</option>
                        {activePlan.days.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Day Selector Tabs — scrollable single row on narrow screens */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {activePlan.days.map((d) => {
                const active = currentDay?.id === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDayId(d.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#C6F135] text-[#0B0D10]'
                        : 'surface-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="whitespace-nowrap">{d.name}</span>
                    <span
                      className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-[#0B0D10]/15 text-[#0B0D10]' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {d.exercises.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Day Editor Card */}
            {currentDay && (
              <div className="surface-card overflow-hidden rounded-3xl">
                {/* Visual Day Banner — natural height so small screens never clip */}
                <div className="relative min-h-[7rem] overflow-hidden sm:min-h-[8rem]">
                  <img
                    src={getCategoryImage(currentDay.category)}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D10]/95 via-[#0B0D10]/78 to-[#0B0D10]/35" />
                  <div className="relative z-10 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0 flex-1">
                      <input
                        value={currentDay.name}
                        aria-label="Workout day name"
                        onChange={(e) => mutateDay(currentDay.id, (d) => ({ ...d, name: e.target.value }))}
                        className="font-display w-full min-w-0 bg-transparent text-2xl font-extrabold uppercase tracking-wide text-white outline-none focus:text-[#C6F135] sm:text-3xl"
                      />
                      <p className="text-xs text-zinc-300">
                        {currentDay.subtitle} · {countDayWorkingSets(currentDay)} working sets · ~
                        {estimateDayMinutes(currentDay)} min
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => onStartDay(currentDay)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#C6F135] px-4 text-xs font-extrabold uppercase text-[#0B0D10] hover:bg-[#d3f759]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" /> Start
                      </button>
                      <button
                        onClick={() => handleDuplicateDay(currentDay)}
                        title="Duplicate workout day"
                        aria-label="Duplicate workout day"
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/50 text-zinc-200 backdrop-blur transition hover:bg-black/75 hover:text-[#C6F135]"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      {activePlan.days.length > 1 && (
                        <button
                          onClick={() => handleDeleteDay(currentDay.id)}
                          title="Delete workout day"
                          aria-label="Delete workout day"
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/50 text-rose-400 backdrop-blur transition hover:bg-rose-500 hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Exercise Rows */}
                <div className="space-y-3 p-4 sm:p-5">
                  {currentDay.exercises.length === 0 ? (
                    <div className="surface-elevated rounded-2xl py-10 text-center">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        No exercises in this day yet
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Click &ldquo;Add Exercise&rdquo; to build your lineup and watch your muscle map light up.
                      </p>
                    </div>
                  ) : (
                    currentDay.exercises.map((pe, idx) => {
                      const ex = exercisesById.get(pe.exerciseId);
                      if (!ex) return null;
                      const warmupCount = pe.setTypes.filter((t) => t === 'warmup').length;
                      const workingCount = pe.setTypes.filter((t) => t !== 'warmup').length;

                      return (
                        <div
                          key={pe.id}
                          className="surface-elevated rounded-2xl p-3.5 transition hover:border-[var(--border-strong)]"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex flex-col gap-0.5">
                                <button
                                  disabled={idx === 0}
                                  onClick={() => moveExercise(pe.id, -1)}
                                  className="rounded p-0.5 text-[var(--text-muted)] hover:text-[#C6F135] disabled:opacity-25"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  disabled={idx === currentDay.exercises.length - 1}
                                  onClick={() => moveExercise(pe.id, 1)}
                                  className="rounded p-0.5 text-[var(--text-muted)] hover:text-[#C6F135] disabled:opacity-25"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="truncate text-sm font-bold text-[var(--text-primary)]">
                                    {ex.name}
                                  </h4>
                                  {pe.supersetGroup && (
                                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                                      SS {pe.supersetGroup}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                                  <span>{ex.equipment}</span>
                                  <span>·</span>
                                  <span className="text-[#C6F135]">
                                    {ex.primaryMuscles.map((m) => MUSCLE_MAP[m].shortLabel).join(', ')}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => onOpenExercise(ex)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[#C6F135]"
                                title="View visual guide"
                              >
                                <Info className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => removeExercise(pe.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-rose-400"
                                title="Remove exercise"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Quick inline prescription controls */}
                          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-5">
                            {/* Working sets */}
                            <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Work Sets
                              </span>
                              <div className="mt-1 flex items-center justify-between">
                                <button
                                  onClick={() => adjustWorkingSets(pe, -1)}
                                  className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[#C6F135] hover:text-[#0B0D10]"
                                >
                                  −
                                </button>
                                <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                                  {workingCount}
                                </span>
                                <button
                                  onClick={() => adjustWorkingSets(pe, 1)}
                                  className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[#C6F135] hover:text-[#0B0D10]"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* Warmup sets */}
                            <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Warm-ups
                              </span>
                              <div className="mt-1 flex items-center justify-between">
                                <button
                                  onClick={() => adjustWarmups(pe, -1)}
                                  className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[#C6F135] hover:text-[#0B0D10]"
                                >
                                  −
                                </button>
                                <span className="font-mono-num text-sm font-bold text-amber-400">
                                  {warmupCount}
                                </span>
                                <button
                                  onClick={() => adjustWarmups(pe, 1)}
                                  className="h-5 w-5 rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[#C6F135] hover:text-[#0B0D10]"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* Rep range */}
                            <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Rep Range
                              </span>
                              <input
                                value={pe.repRange}
                                onChange={(e) => updatePlannedExercise(pe.id, { repRange: e.target.value })}
                                className="font-mono-num mt-1 w-full bg-transparent text-sm font-bold text-[var(--text-primary)] outline-none"
                              />
                            </div>

                            {/* Rest seconds */}
                            <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Rest (sec)
                              </span>
                              <select
                                value={pe.restSeconds}
                                onChange={(e) =>
                                  updatePlannedExercise(pe.id, { restSeconds: Number(e.target.value) })
                                }
                                className="font-mono-num mt-1 w-full bg-transparent text-sm font-bold text-[var(--text-primary)] outline-none"
                              >
                                {[45, 60, 75, 90, 105, 120, 135, 150, 180, 240].map((sec) => (
                                  <option key={sec} value={sec}>
                                    {sec}s
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* RIR & Superset */}
                            <div className="col-span-2 flex gap-1.5 sm:col-span-1">
                              <div className="flex-1 rounded-lg bg-[var(--bg-surface)] px-2 py-1.5">
                                <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                  RIR
                                </span>
                                <select
                                  value={pe.targetRir}
                                  onChange={(e) =>
                                    updatePlannedExercise(pe.id, { targetRir: Number(e.target.value) })
                                  }
                                  className="font-mono-num mt-1 w-full bg-transparent text-sm font-bold text-[var(--text-primary)] outline-none"
                                >
                                  {[0, 1, 2, 3].map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex-1 rounded-lg bg-[var(--bg-surface)] px-2 py-1.5">
                                <span className="block text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                  Pair
                                </span>
                                <select
                                  value={pe.supersetGroup ?? ''}
                                  onChange={(e) =>
                                    updatePlannedExercise(pe.id, {
                                      supersetGroup: e.target.value || undefined,
                                    })
                                  }
                                  className="mt-1 w-full bg-transparent text-sm font-bold text-amber-400 outline-none"
                                >
                                  <option value="">—</option>
                                  {['A', 'B', 'C', 'D'].map((g) => (
                                    <option key={g} value={g}>
                                      {g}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  <button
                    onClick={() => setPickerOpen(true)}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 text-sm font-bold text-[#C6F135] transition hover:border-[#C6F135] hover:bg-[#C6F135]/10"
                  >
                    <Plus className="h-4 w-4" /> Add Exercise to {currentDay.name}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Weekly Muscle Balance Visualizer */}
          <aside className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
            <div className="surface-card rounded-3xl p-5">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Weekly Volume Heatmap
              </h3>
              <p className="mb-3 text-xs text-[var(--text-muted)]">
                Updates live as you edit your split
              </p>
              <BodyMap mode="volume" volumeData={weeklyVolume} showLegend />
            </div>

            <div className="surface-card rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Hypertrophy Landmarks
                </h3>
                <span className="text-[10px] text-[var(--text-muted)]">sets / week</span>
              </div>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {PRIMARY_DISPLAY_MUSCLES.map((mId) => {
                  const meta = MUSCLE_MAP[mId];
                  const total = Math.round((weeklyVolume[mId]?.total ?? 0) * 10) / 10;
                  const pct = Math.min(100, (total / meta.mrv) * 100);
                  const color =
                    total <= 0.1
                      ? 'var(--text-muted)'
                      : total < meta.mev
                      ? '#0284c7'
                      : total <= meta.mrv
                      ? 'var(--accent)'
                      : '#e11d48';
                  return (
                    <div key={mId}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-secondary)]">{meta.label}</span>
                        <span className="font-mono-num font-bold" style={{ color }}>
                          {total}{' '}
                          <span className="font-normal text-[var(--text-muted)]">
                            / {meta.mavMin}–{meta.mavMax}
                          </span>
                        </span>
                      </div>
                      <div className="relative mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="absolute top-0 bottom-0 bg-[#C6F135]/15"
                          style={{
                            left: `${(meta.mavMin / meta.mrv) * 100}%`,
                            width: `${((meta.mavMax - meta.mavMin) / meta.mrv) * 100}%`,
                          }}
                        />
                        <div
                          className="absolute top-0 bottom-0 left-0 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Add Exercise Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Add exercise to ${currentDay?.name ?? 'day'}`}
            className="surface-card flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Add to {currentDay?.name}
              </h3>
              <button
                onClick={() => setPickerOpen(false)}
                aria-label="Close exercise picker"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-[var(--border-subtle)] p-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search exercise, muscle, or equipment..."
                  className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setPickerMuscle('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    pickerMuscle === 'all'
                      ? 'bg-[#C6F135] text-[#0B0D10]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  All
                </button>
                {PRIMARY_DISPLAY_MUSCLES.map((m) => (
                  <button
                    key={m}
                    onClick={() => setPickerMuscle(m)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      pickerMuscle === m
                        ? 'bg-[#C6F135] text-[#0B0D10]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {MUSCLE_MAP[m].shortLabel}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
              {filteredPickerExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => addExerciseToDay(ex.id)}
                  className="surface-elevated flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:border-[#C6F135]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">{ex.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {ex.equipment} ·{' '}
                      <span className="text-[#C6F135]">
                        {ex.primaryMuscles.map((m) => MUSCLE_MAP[m].label).join(', ')}
                      </span>
                    </p>
                  </div>
                  <span className="ml-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C6F135]/15 text-[#C6F135]">
                    <Plus className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* New Workout Day Modal */}
      {newDayModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setNewDayModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="New workout day"
            className="surface-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                New Workout Day
              </h3>
              <button
                onClick={() => setNewDayModal(false)}
                aria-label="Close new day dialog"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Day Name
                </label>
                <input
                  value={newDayName}
                  onChange={(e) => setNewDayName(e.target.value)}
                  placeholder="e.g. Arms & Delts"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Target Focus Subtitle
                </label>
                <input
                  value={newDaySubtitle}
                  onChange={(e) => setNewDaySubtitle(e.target.value)}
                  placeholder="e.g. Biceps, Triceps & Lateral Delts"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Theme Image
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['push', 'pull', 'legs', 'upper', 'arms', 'full'] as DayCategory[]).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setNewDayCat(cat)}
                      className={`h-9 rounded-lg text-xs font-bold capitalize ${
                        newDayCat === cat
                          ? 'bg-[#C6F135] text-[#0B0D10]'
                          : 'surface-elevated text-[var(--text-secondary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={handleAddNewDay}
              className="h-11 w-full rounded-xl bg-[#C6F135] text-sm font-bold text-[#0B0D10] hover:bg-[#d3f759]"
            >
              Create Day
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
