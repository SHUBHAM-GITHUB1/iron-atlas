import React, { useMemo, useState } from 'react';
import { Search, Plus, X, TrendingUp, Filter, PlayCircle } from 'lucide-react';
import type { Equipment, Exercise, MuscleId, WorkoutSession } from '../types';
import { MUSCLE_MAP, PRIMARY_DISPLAY_MUSCLES } from '../data/muscles';
import { BodyMap } from './BodyMap';
import { formatWeight, getBestExercise1RM } from '../utils/calculations';

interface ExerciseLibraryViewProps {
  exercises: Exercise[];
  sessions: WorkoutSession[];
  unit: 'kg' | 'lbs';
  initialMuscleFilter: MuscleId | null;
  onClearInitialMuscle: () => void;
  onOpenExercise: (exercise: Exercise) => void;
  onCreateCustomExercise: (exercise: Exercise) => void;
}

const EQUIPMENTS: Array<Equipment | 'All'> = [
  'All',
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'EZ Bar',
  'Smith Machine',
];

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  exercises,
  sessions,
  unit,
  initialMuscleFilter,
  onClearInitialMuscle,
  onOpenExercise,
  onCreateCustomExercise,
}) => {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId | null>(initialMuscleFilter);
  const [equipment, setEquipment] = useState<Equipment | 'All'>('All');
  const [tierFilter, setTierFilter] = useState<'All' | 'S' | 'A' | 'B'>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [mobileMapOpen, setMobileMapOpen] = useState(false);

  React.useEffect(() => {
    if (!createOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [createOpen]);

  // Sync external muscle jump (e.g. from Dashboard Recovery Atlas)
  React.useEffect(() => {
    if (initialMuscleFilter) {
      setSelectedMuscle(initialMuscleFilter);
      onClearInitialMuscle();
    }
  }, [initialMuscleFilter, onClearInitialMuscle]);

  // Custom Exercise form state
  const [newName, setNewName] = useState('');
  const [newEquip, setNewEquip] = useState<Equipment>('Machine');
  const [newPrimary, setNewPrimary] = useState<MuscleId>('chest');
  const [newSecondary, setNewSecondary] = useState<MuscleId | ''>('');
  const [newReps, setNewReps] = useState('8-12');
  const [newTip, setNewTip] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedMuscle) {
        if (!ex.primaryMuscles.includes(selectedMuscle) && !ex.secondaryMuscles.includes(selectedMuscle)) {
          return false;
        }
      }
      if (equipment !== 'All' && ex.equipment !== equipment) return false;
      if (tierFilter !== 'All' && ex.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.pattern.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => MUSCLE_MAP[m].label.toLowerCase().includes(q))
      );
    });
  }, [exercises, query, selectedMuscle, equipment, tierFilter]);

  const handleSaveCustom = () => {
    if (!newName.trim()) return;
    const custom: Exercise = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      equipment: newEquip,
      pattern: 'Isolation',
      tier: 'A',
      difficulty: 'Intermediate',
      primaryMuscles: [newPrimary],
      secondaryMuscles: newSecondary && newSecondary !== newPrimary ? [newSecondary] : [],
      tempo: '3-1-1-0',
      defaultRestSeconds: 90,
      defaultRepRange: newReps || '8-12',
      cues: [
        'Establish a stable base before starting the set.',
        'Control the eccentric smoothly into a full stretch.',
        'Drive firmly through the target muscle and avoid momentum.',
      ],
      mistakes: ['Using excessive weight and cutting range of motion short.'],
      proTip: newTip.trim() || 'Track reps and load week-over-week for steady hypertrophy.',
      isCustom: true,
    };
    onCreateCustomExercise(custom);
    setCreateOpen(false);
    setNewName('');
    setNewTip('');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Title Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C6F135]">
            Visual Guide · {exercises.length} Movements
          </p>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-4xl">
            Exercise Library
          </h1>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#C6F135] px-4 text-xs font-extrabold uppercase text-[#0B0D10] hover:bg-[#d3f759]"
        >
          <Plus className="h-4 w-4" /> Custom Exercise
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[310px_1fr]">
        {/* Left Sticky Interactive Body Filter — collapsible on <xl so exercises sit above the fold */}
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <div className="surface-card overflow-hidden rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setMobileMapOpen((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-muted)] xl:pointer-events-none"
              >
                <Filter className="h-3.5 w-3.5 text-[#C6F135]" />
                <span>{selectedMuscle ? MUSCLE_MAP[selectedMuscle].label : 'Filter by Muscle'}</span>
                <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[9px] text-[var(--text-secondary)] xl:hidden">
                  {mobileMapOpen ? 'Hide Map' : 'Body Map'}
                </span>
              </button>
              {selectedMuscle && (
                <button
                  onClick={() => setSelectedMuscle(null)}
                  className="text-[11px] font-bold text-[#C6F135] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className={`${mobileMapOpen ? 'block' : 'hidden'} mt-3 xl:block`}>
              <BodyMap
                mode="focus"
                primaryMuscles={selectedMuscle ? [selectedMuscle] : []}
                selectedMuscle={selectedMuscle}
                onSelectMuscle={(m) => setSelectedMuscle((prev) => (prev === m ? null : m))}
              />
            </div>
            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto border-t border-[var(--border-subtle)] pt-3 xl:flex-wrap xl:overflow-visible">
              {PRIMARY_DISPLAY_MUSCLES.map((m) => (
                <button
                  key={m}
                  onClick={() => setSelectedMuscle((prev) => (prev === m ? null : m))}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                    selectedMuscle === m
                      ? 'bg-[#C6F135] text-[#0B0D10]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {MUSCLE_MAP[m].shortLabel}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right: Search + Cards Grid */}
        <div className="min-w-0 space-y-4">
          {/* Search & Filters Bar */}
          <div className="surface-card space-y-3 rounded-2xl p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search bench, lateral, cable, squat..."
                  className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] pl-10 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                {(['All', 'S', 'A', 'B'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTierFilter(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      tierFilter === t
                        ? 'bg-[#C6F135] text-[#0B0D10]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t === 'All' ? 'All Tiers' : `${t}-Tier`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENTS.map((eq) => (
                <button
                  key={eq}
                  onClick={() => setEquipment(eq)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    equipment === eq
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {eq}
                </button>
              ))}
            </div>
          </div>

          {/* Count line */}
          <div className="flex items-center justify-between px-1 text-xs text-[var(--text-muted)]">
            <span>
              Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> exercises
              {selectedMuscle ? ` targeting ${MUSCLE_MAP[selectedMuscle].label}` : ''}
            </span>
          </div>

          {/* Exercise Cards */}
          {filtered.length === 0 ? (
            <div className="surface-card rounded-3xl py-16 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">No exercises match those filters</p>
              <button
                onClick={() => {
                  setQuery('');
                  setSelectedMuscle(null);
                  setEquipment('All');
                  setTierFilter('All');
                }}
                className="mt-3 rounded-lg bg-[#C6F135]/15 px-4 py-1.5 text-xs font-bold text-[#C6F135]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-2">
              {filtered.map((ex) => {
                const best = getBestExercise1RM(ex.id, sessions);
                const frontRelevant =
                  ex.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'back');
                const backRelevant =
                  ex.primaryMuscles.some((m) => MUSCLE_MAP[m].view !== 'front');

                return (
                  <button
                    key={ex.id}
                    onClick={() => onOpenExercise(ex)}
                    className="surface-card group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl p-3 text-left transition hover:border-[#C6F135]/60 hover:bg-[var(--bg-elevated)]/70 sm:gap-4 sm:p-3.5"
                  >
                    {/* Crisp Mini Anatomical Muscle Thumbnail */}
                    <div className="flex h-20 w-[68px] shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] p-1 sm:h-24 sm:w-[84px] sm:p-1.5">
                      <BodyMap
                        mode="focus"
                        primaryMuscles={ex.primaryMuscles}
                        secondaryMuscles={ex.secondaryMuscles}
                        showFront={frontRelevant || !backRelevant}
                        showBack={!frontRelevant && backRelevant}
                        compact
                        compactHeight={72}
                        interactive={false}
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            ex.tier === 'S'
                              ? 'bg-[#C6F135] text-[#0B0D10]'
                              : ex.tier === 'A'
                              ? 'bg-sky-500/20 text-sky-400'
                              : 'bg-zinc-700/60 text-zinc-300'
                          }`}
                        >
                          {ex.tier}-Tier
                        </span>
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                          {ex.equipment}
                        </span>
                        {ex.isCustom && (
                          <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-300">
                            Custom
                          </span>
                        )}
                      </div>

                      <h3 className="truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[#C6F135]">
                        {ex.name}
                      </h3>

                      <div className="flex flex-wrap gap-1">
                        {ex.primaryMuscles.map((m) => (
                          <span
                            key={m}
                            className="rounded-md bg-[#C6F135]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#C6F135]"
                          >
                            {MUSCLE_MAP[m].label}
                          </span>
                        ))}
                        {ex.secondaryMuscles.slice(0, 2).map((m) => (
                          <span
                            key={m}
                            className="rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] text-amber-400"
                          >
                            {MUSCLE_MAP[m].shortLabel}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[10px] text-[var(--text-muted)]">
                        <span className="font-mono-num">
                          {ex.defaultRepRange} reps · {ex.defaultRestSeconds}s rest
                        </span>
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {best > 0 && (
                            <span className="font-mono-num flex items-center gap-0.5 font-bold text-[#C6F135]">
                              <TrendingUp className="h-3 w-3" /> {formatWeight(best, unit)}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--text-secondary)] group-hover:bg-[#C6F135] group-hover:text-[#0B0D10] transition">
                            <PlayCircle className="h-2.5 w-2.5" /> Demo
                          </span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Custom Exercise Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="New custom exercise"
            className="surface-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                New Custom Exercise
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                aria-label="Close custom exercise dialog"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Exercise Name
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Pendulum Squat"
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Equipment
                  </label>
                  <select
                    value={newEquip}
                    onChange={(e) => setNewEquip(e.target.value as Equipment)}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-sm text-[var(--text-primary)] outline-none"
                  >
                    {EQUIPMENTS.filter((e) => e !== 'All').map((eq) => (
                      <option key={eq} value={eq}>
                        {eq}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Default Reps
                  </label>
                  <input
                    value={newReps}
                    onChange={(e) => setNewReps(e.target.value)}
                    placeholder="8-12"
                    className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Primary Muscle
                  </label>
                  <select
                    value={newPrimary}
                    onChange={(e) => setNewPrimary(e.target.value as MuscleId)}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-sm text-[var(--text-primary)] outline-none"
                  >
                    {Object.values(MUSCLE_MAP).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Secondary (Optional)
                  </label>
                  <select
                    value={newSecondary}
                    onChange={(e) => setNewSecondary(e.target.value as MuscleId | '')}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-sm text-[var(--text-primary)] outline-none"
                  >
                    <option value="">None</option>
                    {Object.values(MUSCLE_MAP).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Form Cue / Tip
                </label>
                <input
                  value={newTip}
                  onChange={(e) => setNewTip(e.target.value)}
                  placeholder="Optional personal note..."
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
            </div>
            <button
              onClick={handleSaveCustom}
              className="h-11 w-full rounded-xl bg-[#C6F135] text-sm font-bold text-[#0B0D10] hover:bg-[#d3f759]"
            >
              Add to Library
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
