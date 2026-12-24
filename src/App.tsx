import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  LayoutDashboard,
  ClipboardList,
  Dumbbell,
  LineChart,
  Settings,
  Play,
  Sun,
  Moon,
  X,
  Search,
} from 'lucide-react';
import type {
  ActiveWorkout,
  AppView,
  BodyMetricEntry,
  Exercise,
  LoggedExercise,
  MuscleId,
  UserPreferences,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession,
} from './types';
import { BUILTIN_EXERCISES } from './data/exercises';
import { PLAN_TEMPLATES } from './data/plans';
import { generateSampleBodyMetrics, generateSampleSessions } from './data/sampleHistory';
import {
  formatClock,
  getDefaultPreferences,
  getLastExercisePerformance,
  isValidImportedState,
  playTimerChime,
} from './utils/calculations';
import { DashboardView } from './components/DashboardView';
import { PlansView } from './components/PlansView';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { ProgressView } from './components/ProgressView';
import { ActiveWorkoutLogger } from './components/ActiveWorkoutLogger';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { CommandPalette } from './components/CommandPalette';
import { ToastStack, type ToastItem } from './components/Toast';

const STORAGE_KEY = 'iron_atlas_state_v1';

interface PersistedState {
  activePlan: WorkoutPlan;
  customExercises: Exercise[];
  sessions: WorkoutSession[];
  bodyMetrics: BodyMetricEntry[];
  preferences: UserPreferences;
  activeWorkout: ActiveWorkout | null;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.activePlan && parsed.preferences) {
        return {
          activePlan: parsed.activePlan,
          customExercises: parsed.customExercises ?? [],
          sessions: parsed.sessions ?? [],
          bodyMetrics: parsed.bodyMetrics ?? [],
          preferences: { ...getDefaultPreferences(), ...parsed.preferences },
          activeWorkout: parsed.activeWorkout ?? null,
        };
      }
    }
  } catch {
    // Fallback to fresh seeded state
  }
  return {
    activePlan: structuredClone(PLAN_TEMPLATES[0]),
    customExercises: [],
    sessions: generateSampleSessions(),
    bodyMetrics: generateSampleBodyMetrics(),
    preferences: getDefaultPreferences(),
    activeWorkout: null,
  };
}

export function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [view, setView] = useState<AppView>('dashboard');
  const [loggerOpen, setLoggerOpen] = useState(Boolean(state.activeWorkout));
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [progressInitialTab, setProgressInitialTab] = useState<'strength' | 'body' | 'history' | 'tools' | undefined>(undefined);
  const [libraryMuscleJump, setLibraryMuscleJump] = useState<MuscleId | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingStartDay, setPendingStartDay] = useState<WorkoutDay | null>(null);

  // Lifted wall-clock rest timer (survives tab throttling & logger minimize)
  const [restTotal, setRestTotal] = useState(0);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [restPausedRemaining, setRestPausedRemaining] = useState<number | null>(null);
  const [restRemaining, setRestRemaining] = useState(0);
  const storageWarnedRef = useRef(false);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'accent') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  // Global Ctrl+K / Cmd+K quick search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const startRest = useCallback((seconds: number) => {
    const clean = Math.max(1, Math.round(seconds));
    setRestTotal(clean);
    setRestPausedRemaining(null);
    setRestEndsAt(Date.now() + clean * 1000);
    setRestRemaining(clean);
  }, []);

  const adjustRest = useCallback((deltaSeconds: number) => {
    if (restPausedRemaining !== null) {
      const next = Math.max(1, restPausedRemaining + deltaSeconds);
      setRestPausedRemaining(next);
      setRestRemaining(next);
      if (next > restTotal) setRestTotal(next);
      return;
    }
    if (restEndsAt !== null) {
      const remaining = Math.max(0, (restEndsAt - Date.now()) / 1000);
      const next = Math.max(1, Math.ceil(remaining + deltaSeconds));
      setRestEndsAt(Date.now() + next * 1000);
      setRestRemaining(next);
      if (next > restTotal) setRestTotal(next);
    }
  }, [restEndsAt, restPausedRemaining, restTotal]);

  const toggleRestPause = useCallback(() => {
    if (restPausedRemaining !== null) {
      setRestEndsAt(Date.now() + restPausedRemaining * 1000);
      setRestPausedRemaining(null);
    } else if (restEndsAt !== null) {
      const rem = Math.max(1, Math.ceil((restEndsAt - Date.now()) / 1000));
      setRestPausedRemaining(rem);
      setRestEndsAt(null);
      setRestRemaining(rem);
    }
  }, [restEndsAt, restPausedRemaining]);

  const stopRest = useCallback(() => {
    setRestEndsAt(null);
    setRestPausedRemaining(null);
    setRestRemaining(0);
    setRestTotal(0);
  }, []);

  // Tick lifted rest timer against wall clock so mobile backgrounding never drifts
  useEffect(() => {
    if (restEndsAt === null) return;
    const sync = () => {
      const rem = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
      setRestRemaining(rem);
      if (rem <= 0) {
        setRestEndsAt(null);
        setRestTotal(0);
        if (latestStateRef.current.preferences.soundEnabled) playTimerChime();
        notify('Rest complete — time for your next set!', 'info');
      }
    };
    sync();
    const id = setInterval(sync, 250);
    return () => clearInterval(id);
  }, [restEndsAt, notify]);

  const navigate = useCallback(
    (nextView: AppView, progressTab?: 'strength' | 'body' | 'history' | 'tools') => {
      if (nextView === 'progress') {
        setProgressInitialTab(progressTab);
      }
      setView(nextView);
    },
    []
  );

  // Persist automatically with debounce + immediate flush on tab hide/unload
  useEffect(() => {
    const persist = (snapshot: PersistedState) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        if (!storageWarnedRef.current) {
          storageWarnedRef.current = true;
          notify('Storage quota reached — export a JSON backup soon.', 'info');
        }
      }
    };
    const timer = window.setTimeout(() => persist(state), 250);
    const flush = () => persist(latestStateRef.current);
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [state, notify]);

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
  }, [state.preferences.theme]);

  const allExercises = useMemo(
    () => [...BUILTIN_EXERCISES, ...state.customExercises],
    [state.customExercises]
  );

  const exercisesById = useMemo(
    () => new Map(allExercises.map((ex) => [ex.id, ex])),
    [allExercises]
  );

  const launchWorkoutDay = (day: WorkoutDay) => {
    const loggedExercises: LoggedExercise[] = day.exercises.map((pe) => {
      const last = getLastExercisePerformance(pe.exerciseId, state.sessions);
      return {
        id: `le-${pe.id}-${Date.now()}`,
        exerciseId: pe.exerciseId,
        targetRepRange: pe.repRange,
        targetRir: pe.targetRir,
        restSeconds: pe.restSeconds,
        notes: pe.notes,
        supersetGroup: pe.supersetGroup,
        sets: pe.setTypes.map((type, sIdx) => ({
          id: `ls-${pe.id}-${sIdx}-${Date.now()}`,
          type,
          weightKg: last?.sets[sIdx]?.weightKg ?? (type === 'warmup' ? 20 : 0),
          reps: last?.sets[sIdx]?.reps ?? (parseInt(pe.repRange, 10) || 10),
          rir: pe.targetRir,
          completed: false,
        })),
      };
    });

    const active: ActiveWorkout = {
      id: `aw-${Date.now()}`,
      planId: state.activePlan.id,
      planName: state.activePlan.name,
      dayId: day.id,
      dayName: day.name,
      category: day.category,
      startedAt: new Date().toISOString(),
      exercises: loggedExercises,
      currentExerciseIndex: 0,
    };

    stopRest();
    setState((prev) => ({ ...prev, activeWorkout: active }));
    setLoggerOpen(true);
  };

  const startWorkoutDay = (day: WorkoutDay) => {
    if (state.activeWorkout) {
      if (state.activeWorkout.dayId === day.id) {
        setLoggerOpen(true);
        return;
      }
      setPendingStartDay(day);
      return;
    }
    launchWorkoutDay(day);
  };

  const handleCompleteWorkout = (session: WorkoutSession) => {
    stopRest();
    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, session],
      activeWorkout: null,
    }));
    setLoggerOpen(false);
    setView('dashboard');
    notify(`Saved ${session.dayName} · ${session.workingSets} sets logged!`, 'accent');
  };

  const handleAddExerciseToDay = (dayId: string, exerciseId: string) => {
    const ex = exercisesById.get(exerciseId);
    const day = state.activePlan.days.find((d) => d.id === dayId);
    if (!ex) return;
    setState((prev) => ({
      ...prev,
      activePlan: {
        ...prev.activePlan,
        days: prev.activePlan.days.map((d) =>
          d.id !== dayId
            ? d
            : {
                ...d,
                exercises: [
                  ...d.exercises,
                  {
                    id: `pe-${Date.now()}`,
                    exerciseId,
                    sets: 3,
                    setTypes: ['working', 'working', 'working'],
                    repRange: ex.defaultRepRange,
                    targetRir: 1,
                    restSeconds: ex.defaultRestSeconds,
                  },
                ],
              }
        ),
      },
    }));
    notify(`Added ${ex.name} to ${day?.name ?? 'plan'}`, 'accent');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironatlas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (text: string): boolean => {
    try {
      const parsed: unknown = JSON.parse(text);
      if (!isValidImportedState(parsed)) return false;
      stopRest();
      setState((prev) => ({
        activePlan: parsed.activePlan,
        customExercises: parsed.customExercises ?? prev.customExercises,
        sessions: parsed.sessions ?? prev.sessions,
        bodyMetrics: (parsed.bodyMetrics as BodyMetricEntry[] | undefined) ?? prev.bodyMetrics,
        preferences: { ...prev.preferences, ...(parsed.preferences ?? {}) },
        activeWorkout: null,
      }));
      return true;
    } catch {
      return false;
    }
  };

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Today', icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { id: 'plans', label: 'Plans', icon: <ClipboardList className="h-4.5 w-4.5" /> },
    { id: 'exercises', label: 'Exercises', icon: <Dumbbell className="h-4.5 w-4.5" /> },
    { id: 'progress', label: 'Progress', icon: <LineChart className="h-4.5 w-4.5" /> },
  ];

  const showSampleBanner =
    !state.preferences.sampleDataDismissed &&
    state.sessions.some((s) => /^s-\d+$/.test(s.id));

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] atlas-grid-bg">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-5 backdrop-blur lg:flex">
        {/* Brand Logo */}
        <button
          onClick={() => navigate('dashboard')}
          className="mb-5 flex items-center gap-2.5 px-2 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C6F135] text-[#0B0D10] shadow-lg shadow-[#C6F135]/20">
            <Dumbbell className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-display block text-2xl font-extrabold uppercase leading-none tracking-wide text-[var(--text-primary)]">
              Iron<span className="text-[#C6F135]">Atlas</span>
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[var(--text-muted)]">
              Hypertrophy OS
            </span>
          </div>
        </button>

        {/* Quick Search Trigger */}
        <button
          onClick={() => setSearchOpen(true)}
          className="surface-elevated mb-5 flex h-9 w-full items-center justify-between rounded-xl px-3 text-xs text-[var(--text-muted)] transition hover:border-[#C6F135]/60 hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" /> Quick jump...
          </span>
          <span className="font-mono-num rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9px] font-bold">
            ⌘K
          </span>
        </button>

        {/* Primary Nav with smooth sliding layoutId pill */}
        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'text-[#0B0D10]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-[#C6F135] shadow-md shadow-[#C6F135]/15"
                  />
                )}
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Minimized Active Workout Resume Pill */}
          {state.activeWorkout && !loggerOpen && (
            <button
              onClick={() => setLoggerOpen(true)}
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-[#C6F135]/40 bg-[#C6F135]/12 px-3 py-2.5 text-left transition hover:bg-[#C6F135]/20"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#C6F135]">
                  {restRemaining > 0 ? `Rest · ${formatClock(restRemaining)}` : 'Live Session'}
                </p>
                <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                  {state.activeWorkout.dayName}
                </p>
              </div>
              <Play className="h-4 w-4 shrink-0 fill-current text-[#C6F135]" />
            </button>
          )}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() =>
                setState((p) => ({
                  ...p,
                  preferences: {
                    ...p.preferences,
                    unit: p.preferences.unit === 'kg' ? 'lbs' : 'kg',
                  },
                }))
              }
              className="surface-elevated h-9 rounded-xl font-mono-num text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[#C6F135]"
            >
              {state.preferences.unit}
            </button>
            <button
              onClick={() =>
                setState((p) => ({
                  ...p,
                  preferences: {
                    ...p.preferences,
                    theme: p.preferences.theme === 'dark' ? 'light' : 'dark',
                  },
                }))
              }
              className="surface-elevated flex h-9 items-center justify-center rounded-xl text-[var(--text-primary)] hover:border-[#C6F135]"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {state.preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-4 w-4" />
            <span>Settings & Backup</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur sm:px-4 lg:hidden">
        <button
          onClick={() => navigate('dashboard')}
          className="flex min-w-0 items-center gap-2 text-left"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C6F135] text-[#0B0D10]">
            <Dumbbell className="h-4 w-4 stroke-[2.5]" />
          </div>
          <span className="font-display truncate text-xl font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
            Iron<span className="text-[#C6F135]">Atlas</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            className="surface-elevated flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
            aria-label="Quick search"
          >
            <Search className="h-4 w-4" />
          </button>
          {state.activeWorkout && !loggerOpen && (
            <button
              onClick={() => setLoggerOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#C6F135] px-2 text-[11px] font-bold text-[#0B0D10] sm:px-2.5"
              aria-label="Resume active workout"
            >
              <Play className="h-3 w-3 fill-current" />
              <span className="font-mono-num">
                {restRemaining > 0 ? formatClock(restRemaining) : 'Resume'}
              </span>
            </button>
          )}
          <button
            onClick={() =>
              setState((p) => ({
                ...p,
                preferences: {
                  ...p.preferences,
                  unit: p.preferences.unit === 'kg' ? 'lbs' : 'kg',
                },
              }))
            }
            className="surface-elevated h-8 rounded-lg px-2 font-mono-num text-[11px] font-bold uppercase sm:px-2.5"
            aria-label="Toggle weight unit"
          >
            {state.preferences.unit}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="surface-elevated flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
            aria-label="Open settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area — truly centered beside desktop sidebar on ultrawide */}
      <div className="lg:pl-[236px]">
        <main className="mx-auto w-full max-w-[1400px] min-w-0 px-3 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 lg:px-8 lg:pt-7 lg:pb-8">
        {showSampleBanner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C6F135]/25 bg-[#C6F135]/8 px-4 py-2.5 text-xs">
            <span className="text-[var(--text-secondary)]">
              Pre-loaded with a <strong className="text-[#C6F135]">6-week sample log</strong> so charts & muscle recovery look live immediately.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setState((p) => ({
                    ...p,
                    sessions: [],
                    bodyMetrics: [],
                    preferences: { ...p.preferences, sampleDataDismissed: true },
                  }))
                }
                className="font-bold text-[#C6F135] hover:underline"
              >
                Clear & Start Fresh
              </button>
              <button
                onClick={() =>
                  setState((p) => ({
                    ...p,
                    preferences: { ...p.preferences, sampleDataDismissed: true },
                  }))
                }
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Dismiss sample data banner"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {view === 'dashboard' && (
              <DashboardView
                activePlan={state.activePlan}
                exercisesById={exercisesById}
                totalExercises={allExercises.length}
                sessions={state.sessions}
                activeWorkout={state.activeWorkout}
                preferences={state.preferences}
                onStartDay={startWorkoutDay}
                onResumeWorkout={() => setLoggerOpen(true)}
                onNavigate={navigate}
                onExploreMuscle={(m) => {
                  setLibraryMuscleJump(m);
                  navigate('exercises');
                }}
                onOpenExercise={setDetailExercise}
                onOpenSearch={() => setSearchOpen(true)}
              />
            )}

            {view === 'plans' && (
              <PlansView
                activePlan={state.activePlan}
                exercises={allExercises}
                exercisesById={exercisesById}
                onUpdatePlan={(nextPlan) => setState((p) => ({ ...p, activePlan: nextPlan }))}
                onActivateTemplate={(tpl) => {
                  setState((p) => ({ ...p, activePlan: structuredClone(tpl) }));
                  notify(`Activated ${tpl.name}`, 'accent');
                }}
                onStartDay={startWorkoutDay}
                onOpenExercise={setDetailExercise}
                onNotify={notify}
              />
            )}

            {view === 'exercises' && (
              <ExerciseLibraryView
                exercises={allExercises}
                sessions={state.sessions}
                unit={state.preferences.unit}
                initialMuscleFilter={libraryMuscleJump}
                onClearInitialMuscle={() => setLibraryMuscleJump(null)}
                onOpenExercise={setDetailExercise}
                onCreateCustomExercise={(ex) => {
                  setState((p) => ({ ...p, customExercises: [...p.customExercises, ex] }));
                  notify(`Created ${ex.name}`, 'accent');
                }}
              />
            )}

            {view === 'progress' && (
              <ProgressView
                sessions={state.sessions}
                bodyMetrics={state.bodyMetrics}
                activePlan={state.activePlan}
                exercises={allExercises}
                exercisesById={exercisesById}
                preferences={state.preferences}
                initialTab={progressInitialTab}
                onAddBodyMetric={(entry) => {
                  setState((p) => {
                    const exists = p.bodyMetrics.some((b) => b.date === entry.date);
                    return {
                      ...p,
                      bodyMetrics: exists
                        ? p.bodyMetrics.map((b) => (b.date === entry.date ? entry : b))
                        : [...p.bodyMetrics, entry],
                    };
                  });
                  notify('Body check-in saved', 'accent');
                }}
                onDeleteBodyMetric={(id) =>
                  setState((p) => ({
                    ...p,
                    bodyMetrics: p.bodyMetrics.filter((b) => b.id !== id),
                  }))
                }
                onDeleteSession={(id) =>
                  setState((p) => ({
                    ...p,
                    sessions: p.sessions.filter((s) => s.id !== id),
                  }))
                }
              />
            )}
          </motion.div>
        </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {navItems.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-bold transition ${
                active ? 'text-[#C6F135]' : 'text-[var(--text-muted)]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Focus Live Workout Logger */}
      {state.activeWorkout && loggerOpen && (
        <ActiveWorkoutLogger
          workout={state.activeWorkout}
          exercises={allExercises}
          exercisesById={exercisesById}
          sessions={state.sessions}
          preferences={state.preferences}
          restTotal={restTotal}
          restRemaining={restRemaining}
          restPaused={restPausedRemaining !== null}
          onStartRest={startRest}
          onAdjustRest={adjustRest}
          onToggleRestPause={toggleRestPause}
          onSkipRest={stopRest}
          onChange={(next) => setState((p) => ({ ...p, activeWorkout: next }))}
          onMinimize={() => setLoggerOpen(false)}
          onDiscard={() => {
            stopRest();
            setState((p) => ({ ...p, activeWorkout: null }));
            setLoggerOpen(false);
          }}
          onComplete={handleCompleteWorkout}
          onOpenExerciseGuide={setDetailExercise}
          onNotify={notify}
        />
      )}

      {/* Active Workout Replace Guard Modal */}
      <AnimatePresence>
        {pendingStartDay && state.activeWorkout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setPendingStartDay(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Active workout in progress"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="surface-card w-full max-w-sm space-y-4 rounded-2xl p-5 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-2xl font-bold uppercase text-[var(--text-primary)]">
                Session In Progress
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                You already have <strong>{state.activeWorkout.dayName}</strong> live. Replace it with{' '}
                <strong>{pendingStartDay.name}</strong>?
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={() => {
                    setPendingStartDay(null);
                    setLoggerOpen(true);
                  }}
                  className="surface-elevated h-10 flex-1 rounded-xl text-xs font-bold text-[var(--text-primary)]"
                >
                  Resume Current
                </button>
                <button
                  onClick={() => {
                    const target = pendingStartDay;
                    setPendingStartDay(null);
                    launchWorkoutDay(target);
                  }}
                  className="h-10 flex-1 rounded-xl bg-rose-500 text-xs font-bold text-white"
                >
                  Replace Session
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visual Exercise Guide Modal with AnimatePresence */}
      <AnimatePresence>
        {detailExercise && (
          <ExerciseDetailModal
            exercise={detailExercise}
            allExercises={allExercises}
            sessions={state.sessions}
            activePlanDays={state.activePlan.days}
            unit={state.preferences.unit}
            onClose={() => setDetailExercise(null)}
            onAddToDay={handleAddExerciseToDay}
            onSelectExercise={setDetailExercise}
          />
        )}
      </AnimatePresence>

      {/* Ctrl+K Quick Jump Command Palette */}
      <CommandPalette
        open={searchOpen}
        exercises={allExercises}
        activePlan={state.activePlan}
        onClose={() => setSearchOpen(false)}
        onSelectExercise={setDetailExercise}
        onStartDay={startWorkoutDay}
        onNavigate={navigate}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Non-blocking Animated Toasts */}
      <ToastStack toasts={toasts} />

      {/* Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        preferences={state.preferences}
        onUpdate={(patch) =>
          setState((p) => ({ ...p, preferences: { ...p.preferences, ...patch } }))
        }
        onClose={() => setSettingsOpen(false)}
        onExport={handleExport}
        onImport={handleImport}
        onLoadSampleData={() =>
          setState((p) => ({
            ...p,
            sessions: generateSampleSessions(),
            bodyMetrics: generateSampleBodyMetrics(),
            preferences: { ...p.preferences, sampleDataDismissed: false },
          }))
        }
        onClearAllData={() =>
          setState((p) => ({
            ...p,
            sessions: [],
            bodyMetrics: [],
            activeWorkout: null,
            preferences: { ...p.preferences, sampleDataDismissed: true },
          }))
        }
      />
    </div>
    </MotionConfig>
  );
}

export default App;
