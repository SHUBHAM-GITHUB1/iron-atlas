import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  TrendingUp,
  Trophy,
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  Calculator,
  Flame,
  Ruler,
  History,
  X,
} from 'lucide-react';
import type {
  BodyMetricEntry,
  Exercise,
  MuscleId,
  UserPreferences,
  WorkoutPlan,
  WorkoutSession,
} from '../types';
import { MUSCLE_MAP } from '../data/muscles';
import { PlateCalculator } from './PlateCalculatorModal';
import {
  CM_TO_IN,
  KG_TO_LBS,
  computePlanWeeklyVolume,
  displayWeight,
  estimate1RM,
  formatDuration,
  formatVolume,
  formatWeight,
  getExerciseHistory,
  inputToKg,
  toLocalDateKey,
} from '../utils/calculations';

interface ProgressViewProps {
  sessions: WorkoutSession[];
  bodyMetrics: BodyMetricEntry[];
  activePlan: WorkoutPlan;
  exercises: Exercise[];
  exercisesById: Map<string, Exercise>;
  preferences: UserPreferences;
  onAddBodyMetric: (entry: BodyMetricEntry) => void;
  onDeleteBodyMetric: (id: string) => void;
  onDeleteSession: (id: string) => void;
  initialTab?: 'strength' | 'body' | 'history' | 'tools';
}

type ProgressTab = 'strength' | 'body' | 'history' | 'tools';

const RADAR_MUSCLES: MuscleId[] = [
  'chest',
  'lats',
  'upper_back',
  'side_delts',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'abs',
];

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  bodyMetrics,
  activePlan,
  exercises,
  exercisesById,
  preferences,
  onAddBodyMetric,
  onDeleteBodyMetric,
  onDeleteSession,
  initialTab,
}) => {
  const [tab, setTab] = useState<ProgressTab>(initialTab ?? 'strength');
  const prevUnitRef = React.useRef(preferences.unit);

  React.useEffect(() => {
    setTab(initialTab ?? 'strength');
  }, [initialTab]);

  // Exercises that actually appear in logged history
  const loggedExercises = useMemo(() => {
    const ids = new Set<string>();
    sessions.forEach((s) => s.exercises.forEach((e) => ids.add(e.exerciseId)));
    const list = [...ids]
      .map((id) => exercisesById.get(id))
      .filter((x): x is Exercise => Boolean(x));
    return list.length > 0 ? list : exercises.slice(0, 8);
  }, [sessions, exercisesById, exercises]);

  const [selectedExId, setSelectedExId] = useState(
    loggedExercises.find((e) => e.id === 'barbell-bench-press')?.id ?? loggedExercises[0]?.id ?? ''
  );

  // Keep selected exercise valid after history clear / JSON import
  React.useEffect(() => {
    if (!loggedExercises.some((e) => e.id === selectedExId)) {
      setSelectedExId(
        loggedExercises.find((e) => e.id === 'barbell-bench-press')?.id ?? loggedExercises[0]?.id ?? ''
      );
    }
  }, [loggedExercises, selectedExId]);

  const [metricMode, setMetricMode] = useState<'best1RM' | 'topWeight' | 'volume'>('best1RM');

  // Body stats
  const lenUnit = preferences.unit === 'lbs' ? 'in' : 'cm';
  const toDisplayLen = (cm: number) =>
    preferences.unit === 'lbs' ? Math.round(cm * CM_TO_IN * 10) / 10 : Math.round(cm * 10) / 10;
  const fromDisplayLen = (val: number) =>
    preferences.unit === 'lbs' ? Math.round((val / CM_TO_IN) * 10) / 10 : Math.round(val * 10) / 10;
  const fmtLen = (cm: number) => `${toDisplayLen(cm)} ${lenUnit}`;

  const [bodyMetricKey, setBodyMetricKey] = useState<
    'weightKg' | 'bodyFatPct' | 'armsCm' | 'chestCm' | 'waistCm' | 'thighsCm'
  >('weightKg');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const latestMetric = bodyMetrics[bodyMetrics.length - 1];
  const [inWeight, setInWeight] = useState(
    latestMetric ? String(displayWeight(latestMetric.weightKg, preferences.unit, 1)) : '75'
  );
  const [inBf, setInBf] = useState(latestMetric?.bodyFatPct ? String(latestMetric.bodyFatPct) : '');
  const [inChest, setInChest] = useState(latestMetric?.chestCm ? String(toDisplayLen(latestMetric.chestCm)) : '');
  const [inArms, setInArms] = useState(latestMetric?.armsCm ? String(toDisplayLen(latestMetric.armsCm)) : '');
  const [inWaist, setInWaist] = useState(latestMetric?.waistCm ? String(toDisplayLen(latestMetric.waistCm)) : '');
  const [inThighs, setInThighs] = useState(latestMetric?.thighsCm ? String(toDisplayLen(latestMetric.thighsCm)) : '');

  const openCheckInModal = () => {
    setInWeight(
      latestMetric ? String(displayWeight(latestMetric.weightKg, preferences.unit, 1)) : preferences.unit === 'lbs' ? '165' : '75'
    );
    setInBf(latestMetric?.bodyFatPct ? String(latestMetric.bodyFatPct) : '');
    setInChest(latestMetric?.chestCm ? String(toDisplayLen(latestMetric.chestCm)) : '');
    setInArms(latestMetric?.armsCm ? String(toDisplayLen(latestMetric.armsCm)) : '');
    setInWaist(latestMetric?.waistCm ? String(toDisplayLen(latestMetric.waistCm)) : '');
    setInThighs(latestMetric?.thighsCm ? String(toDisplayLen(latestMetric.thighsCm)) : '');
    setCheckInOpen(true);
  };

  React.useEffect(() => {
    if (!checkInOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCheckInOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [checkInOpen]);

  // History expanded session & inline delete confirmations
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [confirmDeleteMetricId, setConfirmDeleteMetricId] = useState<string | null>(null);

  // Tools: 1RM Calculator
  const [rmWeight, setRmWeight] = useState(preferences.unit === 'kg' ? 80 : 185);
  const [rmReps, setRmReps] = useState(8);

  // Tools: TDEE & Macros (always stored in canonical metric, displayed in active unit)
  const [macroWeightKg, setMacroWeightKg] = useState(latestMetric?.weightKg ?? 76);
  const [macroHeightCm, setMacroHeightCm] = useState(178);
  const [macroAge, setMacroAge] = useState(25);
  const [macroSex, setMacroSex] = useState<'male' | 'female'>('male');
  const [macroActivity, setMacroActivity] = useState(1.55);
  const [macroGoal, setMacroGoal] = useState<'lean_bulk' | 'cut' | 'maintain'>(preferences.goal);

  // Convert 1RM weight smoothly when user switches kg <-> lbs
  React.useEffect(() => {
    if (prevUnitRef.current === preferences.unit) return;
    const toLbs = preferences.unit === 'lbs';
    prevUnitRef.current = preferences.unit;
    setRmWeight((w) => {
      const converted = toLbs ? w * KG_TO_LBS : w / KG_TO_LBS;
      const step = toLbs ? 5 : 2.5;
      return Math.max(0, Math.round(converted / step) * step);
    });
  }, [preferences.unit]);

  const tooltipStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-strong)',
    borderRadius: 12,
    fontSize: 12,
    color: 'var(--text-primary)',
  };

  const exerciseChartData = useMemo(() => {
    const raw = getExerciseHistory(selectedExId, sessions);
    return raw.map((p) => ({
      ...p,
      best1RM: displayWeight(p.best1RMKg, preferences.unit, 1),
      topWeight: displayWeight(p.topWeightKg, preferences.unit, 1),
      volume: Math.round(
        preferences.unit === 'lbs' ? p.volumeKg * 2.20462262 : p.volumeKg
      ),
    }));
  }, [selectedExId, sessions, preferences.unit]);

  const weeklyPlanVolume = useMemo(
    () => computePlanWeeklyVolume(activePlan, exercisesById),
    [activePlan, exercisesById]
  );

  const radarData = useMemo(
    () =>
      RADAR_MUSCLES.map((m) => ({
        muscle: MUSCLE_MAP[m].shortLabel,
        sets: Math.round((weeklyPlanVolume[m]?.total ?? 0) * 10) / 10,
        target: Math.round((MUSCLE_MAP[m].mavMin + MUSCLE_MAP[m].mavMax) / 2),
      })),
    [weeklyPlanVolume]
  );

  const volumeBarData = useMemo(
    () =>
      RADAR_MUSCLES.map((m) => ({
        muscle: MUSCLE_MAP[m].shortLabel,
        direct: weeklyPlanVolume[m]?.direct ?? 0,
        indirect: Math.max(0, Math.round(((weeklyPlanVolume[m]?.total ?? 0) - (weeklyPlanVolume[m]?.direct ?? 0)) * 10) / 10),
      })),
    [weeklyPlanVolume]
  );

  // 12-week heatmap (84 local calendar days ending today)
  const heatmapDays = useMemo(() => {
    const byDate = new Map<string, number>();
    sessions.forEach((s) => {
      const key = toLocalDateKey(s.completedAt);
      byDate.set(key, (byDate.get(key) ?? 0) + s.totalVolumeKg);
    });
    const out: Array<{ date: string; vol: number; label: string }> = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = toLocalDateKey(d);
      out.push({
        date: key,
        vol: byDate.get(key) ?? 0,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
    return out;
  }, [sessions]);

  const sortedBodyMetrics = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyMetrics]
  );

  const bodyChartData = useMemo(
    () =>
      sortedBodyMetrics
        .filter((e) => e[bodyMetricKey] !== undefined && e[bodyMetricKey] !== null)
        .map((e) => {
          const val = e[bodyMetricKey] as number;
          const converted =
            bodyMetricKey === 'weightKg'
              ? displayWeight(val, preferences.unit, 1)
              : bodyMetricKey === 'bodyFatPct'
              ? val
              : preferences.unit === 'lbs'
              ? Math.round(val * CM_TO_IN * 10) / 10
              : val;
          return {
            date: new Date(e.date + 'T00:00:00').toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            }),
            value: converted,
          };
        }),
    [sortedBodyMetrics, bodyMetricKey, preferences.unit]
  );

  const calc1RM = useMemo(() => estimate1RM(rmWeight, rmReps), [rmWeight, rmReps]);
  const repMaxRows = [
    { label: '1RM', pct: 1.0 },
    { label: '3RM', pct: 0.93 },
    { label: '5RM', pct: 0.87 },
    { label: '8RM', pct: 0.8 },
    { label: '10RM', pct: 0.75 },
    { label: '12RM', pct: 0.7 },
    { label: '15RM', pct: 0.65 },
  ];

  // TDEE Calculation (Mifflin-St Jeor)
  const macroResults = useMemo(() => {
    const bmr =
      10 * macroWeightKg +
      6.25 * macroHeightCm -
      5 * macroAge +
      (macroSex === 'male' ? 5 : -161);
    const tdee = bmr * macroActivity;
    const calories = Math.round(
      macroGoal === 'lean_bulk' ? tdee + 300 : macroGoal === 'cut' ? tdee - 450 : tdee
    );
    const proteinG = Math.round(macroWeightKg * (macroGoal === 'cut' ? 2.2 : 2.0));
    const fatG = Math.round((calories * 0.25) / 9);
    const carbsG = Math.max(50, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
    return {
      tdee: Math.round(tdee),
      calories,
      proteinG,
      carbsG,
      fatG,
      pie: [
        { name: 'Protein', value: proteinG * 4, grams: proteinG, color: '#C6F135' },
        { name: 'Carbs', value: carbsG * 4, grams: carbsG, color: '#38BDF8' },
        { name: 'Fats', value: fatG * 9, grams: fatG, color: '#F59E0B' },
      ],
    };
  }, [macroWeightKg, macroHeightCm, macroAge, macroSex, macroActivity, macroGoal]);

  const handleSaveCheckIn = () => {
    const wVal = Number(inWeight);
    if (!Number.isFinite(wVal) || wVal <= 0) return;
    const entry: BodyMetricEntry = {
      id: `bm-${Date.now()}`,
      date: toLocalDateKey(),
      weightKg: Math.round(inputToKg(wVal, preferences.unit) * 10) / 10,
      bodyFatPct: inBf ? Number(inBf) : undefined,
      chestCm: inChest ? fromDisplayLen(Number(inChest)) : undefined,
      armsCm: inArms ? fromDisplayLen(Number(inArms)) : undefined,
      waistCm: inWaist ? fromDisplayLen(Number(inWaist)) : undefined,
      thighsCm: inThighs ? fromDisplayLen(Number(inThighs)) : undefined,
    };
    onAddBodyMetric(entry);
    setCheckInOpen(false);
  };

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      ),
    [sessions]
  );

  const tabs: Array<{ id: ProgressTab; label: string; icon: React.ReactNode }> = [
    { id: 'strength', label: 'Strength & Volume', icon: <TrendingUp className="h-3.5 w-3.5" /> },
    { id: 'body', label: 'Body Stats', icon: <Ruler className="h-3.5 w-3.5" /> },
    { id: 'history', label: 'History Log', icon: <History className="h-3.5 w-3.5" /> },
    { id: 'tools', label: 'Plates, 1RM & Macros', icon: <Calculator className="h-3.5 w-3.5" /> },
  ];

  const firstMetric = sortedBodyMetrics[0];

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C6F135]">
            Analytics & Tools
          </p>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[var(--text-primary)] sm:text-4xl">
            Progress & Physique
          </h1>
        </div>
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 sm:flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-[#C6F135] text-[#0B0D10]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: STRENGTH & VOLUME */}
      {tab === 'strength' && (
        <div className="space-y-5">
          {/* Exercise Progression Area Chart */}
          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                  Exercise Strength Curve
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Track progressive overload across every logged workout
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                <select
                  value={selectedExId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  aria-label="Select exercise for strength curve"
                  className="h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[#C6F135] sm:w-auto sm:min-w-[190px]"
                >
                  {loggedExercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 rounded-xl bg-[var(--bg-elevated)] p-0.5 sm:flex">
                  {[
                    { id: 'best1RM', label: 'Est 1RM' },
                    { id: 'topWeight', label: 'Top Set' },
                    { id: 'volume', label: 'Volume' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMetricMode(m.id as typeof metricMode)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                        metricMode === m.id
                          ? 'bg-[#C6F135] text-[#0B0D10]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {exerciseChartData.length < 2 ? (
              <div className="surface-elevated rounded-2xl py-14 text-center text-xs text-[var(--text-muted)]">
                Log this exercise at least twice to plot your strength progression curve.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={exerciseChartData}>
                    <defs>
                      <linearGradient id="strengthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C6F135" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#C6F135" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="dateLabel" tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      domain={['dataMin - 5', 'dataMax + 5']}
                      tick={{ fill: '#98a2b3', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={46}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey={metricMode}
                      name={`${metricMode === 'best1RM' ? 'Est. 1RM' : metricMode === 'topWeight' ? 'Top Weight' : 'Volume'} (${preferences.unit})`}
                      stroke="var(--accent)"
                      strokeWidth={3}
                      fill="url(#strengthGrad)"
                      dot={{ r: 4, fill: '#C6F135', stroke: '#0B0D10', strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Radar + Stacked Bar Balance Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="surface-card min-w-0 rounded-3xl p-4 sm:p-5">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Muscle Symmetry Radar
              </h3>
              <p className="mb-3 text-xs text-[var(--text-muted)]">
                Active split weekly sets (volt) vs optimal MAV midpoint (dashed)
              </p>
              <div className="h-64 w-full sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="68%">
                    <PolarGrid stroke="rgba(148,163,184,0.18)" />
                    <PolarAngleAxis dataKey="muscle" tick={{ fill: '#98a2b3', fontSize: 10 }} />
                    <Radar
                      name="Target MAV"
                      dataKey="target"
                      stroke="#64748b"
                      strokeDasharray="4 4"
                      fill="#64748b"
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                    <Radar
                      name="Your Split"
                      dataKey="sets"
                      stroke="var(--accent)"
                      strokeWidth={2.5}
                      fill="var(--accent)"
                      fillOpacity={0.28}
                      isAnimationActive={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card min-w-0 rounded-3xl p-4 sm:p-5">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Direct vs Indirect Sets / Week
              </h3>
              <p className="mb-3 text-xs text-[var(--text-muted)]">
                Primary work (volt) + secondary stimulus (amber)
              </p>
              <div className="h-64 w-full sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                    <XAxis dataKey="muscle" tick={{ fill: '#98a2b3', fontSize: 9 }} interval={0} angle={-25} textAnchor="end" height={42} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="direct" name="Direct Sets" stackId="a" fill="#C6F135" radius={[0, 0, 4, 4]} isAnimationActive={false} />
                    <Bar dataKey="indirect" name="Indirect (0.5x)" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BODY STATS */}
      {tab === 'body' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-secondary)]">
              Log weekly morning check-ins to track muscle gain vs waist size cleanly.
            </p>
            <button
              onClick={openCheckInModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#C6F135] px-4 text-xs font-extrabold uppercase text-[#0B0D10] hover:bg-[#d3f759]"
            >
              <Plus className="h-4 w-4" /> Log Check-In
            </button>
          </div>

          {/* Summary Delta Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { key: 'weightKg', label: 'Bodyweight', fmt: (v: number) => formatWeight(v, preferences.unit) },
              { key: 'bodyFatPct', label: 'Body Fat', fmt: (v: number) => `${v}%` },
              { key: 'armsCm', label: 'Arms', fmt: fmtLen },
              { key: 'waistCm', label: 'Waist', fmt: fmtLen },
            ].map((card) => {
              const latestVal = latestMetric?.[card.key as keyof BodyMetricEntry] as number | undefined;
              const firstVal = firstMetric?.[card.key as keyof BodyMetricEntry] as number | undefined;
              const delta = latestVal !== undefined && firstVal !== undefined ? latestVal - firstVal : null;
              return (
                <button
                  key={card.key}
                  onClick={() => setBodyMetricKey(card.key as typeof bodyMetricKey)}
                  className={`rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                    bodyMetricKey === card.key
                      ? 'border-[#C6F135] bg-[#C6F135]/10'
                      : 'surface-card hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {card.label}
                  </span>
                  <p className="font-mono-num mt-1.5 text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                    {latestVal !== undefined ? card.fmt(latestVal) : '—'}
                  </p>
                  {delta !== null && Math.abs(delta) > 0.05 && (
                    <p className="font-mono-num mt-0.5 text-[11px] text-[#C6F135]">
                      {delta > 0 ? '+' : ''}
                      {card.key === 'weightKg'
                        ? formatWeight(delta, preferences.unit)
                        : card.key === 'bodyFatPct'
                        ? `${delta.toFixed(1)}%`
                        : `${(preferences.unit === 'lbs' ? delta * CM_TO_IN : delta).toFixed(1)} ${lenUnit}`}{' '}
                      overall
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Measurement Trend
              </h3>
              <div className="flex flex-wrap gap-1">
                {[
                  { k: 'weightKg', label: 'Weight' },
                  { k: 'bodyFatPct', label: 'BF%' },
                  { k: 'chestCm', label: 'Chest' },
                  { k: 'armsCm', label: 'Arms' },
                  { k: 'waistCm', label: 'Waist' },
                  { k: 'thighsCm', label: 'Thighs' },
                ].map((opt) => (
                  <button
                    key={opt.k}
                    onClick={() => setBodyMetricKey(opt.k as typeof bodyMetricKey)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      bodyMetricKey === opt.k
                        ? 'bg-[#C6F135] text-[#0B0D10]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            {bodyChartData.length < 2 ? (
              <div className="surface-elevated rounded-2xl py-14 text-center text-xs text-[var(--text-muted)]">
                Add at least 2 check-ins to visualize your body trend.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bodyChartData}>
                    <defs>
                      <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="date" tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fill: '#98a2b3', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="value" stroke="#38BDF8" strokeWidth={2.5} fill="url(#bodyGrad)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Check-in table */}
          {sortedBodyMetrics.length > 0 && (
            <div className="surface-card overflow-hidden rounded-3xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Weight</th>
                      <th className="px-4 py-3">BF%</th>
                      <th className="px-4 py-3">Chest</th>
                      <th className="px-4 py-3">Arms</th>
                      <th className="px-4 py-3">Waist</th>
                      <th className="px-4 py-3">Thighs</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
                    {[...sortedBodyMetrics].reverse().map((e) => (
                      <tr key={e.id} className="hover:bg-[var(--bg-elevated)]/40">
                        <td className="whitespace-nowrap px-4 py-3 font-sans font-semibold text-[var(--text-primary)]">{e.date}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-bold text-[#C6F135]">{formatWeight(e.weightKg, preferences.unit)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{e.bodyFatPct ? `${e.bodyFatPct}%` : '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{e.chestCm ? fmtLen(e.chestCm) : '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{e.armsCm ? fmtLen(e.armsCm) : '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{e.waistCm ? fmtLen(e.waistCm) : '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{e.thighsCm ? fmtLen(e.thighsCm) : '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {confirmDeleteMetricId === e.id ? (
                            <div className="inline-flex items-center gap-1.5 font-sans">
                              <button
                                onClick={() => {
                                  onDeleteBodyMetric(e.id);
                                  setConfirmDeleteMetricId(null);
                                }}
                                className="rounded bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white"
                              >
                                Delete
                              </button>
                              <button
                                onClick={() => setConfirmDeleteMetricId(null)}
                                className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteMetricId(e.id)}
                              aria-label={`Delete check-in from ${e.date}`}
                              className="text-[var(--text-muted)] hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTORY LOG */}
      {tab === 'history' && (
        <div className="space-y-5">
          {/* 12-Week Consistency Heatmap */}
          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                  12-Week Consistency Map
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {sessions.length} total workouts logged · brightness reflects session tonnage
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span>Rest</span>
                <span className="h-3 w-3 rounded-[3px] bg-[var(--bg-elevated)]" />
                <span className="h-3 w-3 rounded-[3px] bg-[#C6F135]/35" />
                <span className="h-3 w-3 rounded-[3px] bg-[#C6F135]/70" />
                <span className="h-3 w-3 rounded-[3px] bg-[#C6F135]" />
                <span>Heavy</span>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(21,minmax(0,1fr))]">
              {heatmapDays.map((day) => {
                const bg =
                  day.vol === 0
                    ? 'bg-[var(--bg-elevated)]'
                    : day.vol < 4000
                    ? 'bg-[#C6F135]/35'
                    : day.vol < 7000
                    ? 'bg-[#C6F135]/70'
                    : 'bg-[#C6F135]';
                return (
                  <div
                    key={day.date}
                    title={`${day.label}: ${day.vol > 0 ? formatVolume(day.vol, preferences.unit) : 'Rest'}`}
                    className={`aspect-square rounded-[4px] transition hover:ring-2 hover:ring-white/40 ${bg}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Session Cards */}
          <div className="space-y-3">
            {sortedSessions.length === 0 ? (
              <div className="surface-card rounded-3xl py-16 text-center text-sm text-[var(--text-muted)]">
                No completed workouts yet.
              </div>
            ) : (
              sortedSessions.map((s) => {
                const expanded = expandedSessionId === s.id;
                return (
                  <div key={s.id} className="surface-card overflow-hidden rounded-2xl">
                    <button
                      onClick={() => setExpandedSessionId(expanded ? null : s.id)}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[var(--bg-elevated)]/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
                            {s.dayName}
                          </h3>
                          {s.prCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#C6F135]/15 px-2 py-0.5 text-[10px] font-bold text-[#C6F135]">
                              <Trophy className="h-3 w-3" /> {s.prCount} PR
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {new Date(s.completedAt).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          · {formatDuration(s.durationSeconds)} · {s.workingSets} working sets
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                          {formatVolume(s.totalVolumeKg, preferences.unit)}
                        </span>
                        {expanded ? (
                          <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
                        )}
                      </div>
                    </button>

                    {expanded && (
                      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-4 space-y-3">
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {s.exercises.map((le) => {
                            const ex = exercisesById.get(le.exerciseId);
                            const working = le.sets.filter((st) => st.completed && st.type !== 'warmup');
                            return (
                              <div key={le.id} className="surface-card rounded-xl p-3">
                                <p className="text-xs font-bold text-[var(--text-primary)]">
                                  {ex?.name ?? le.exerciseId}
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono-num text-[11px] text-[var(--text-secondary)]">
                                  {working.map((st, idx) => (
                                    <span
                                      key={st.id}
                                      className="rounded bg-[var(--bg-elevated)] px-2 py-0.5"
                                    >
                                      S{idx + 1}: {formatWeight(st.weightKg, preferences.unit, false)}×{st.reps}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-end gap-2">
                          {confirmDeleteSessionId === s.id ? (
                            <>
                              <button
                                onClick={() => setConfirmDeleteSessionId(null)}
                                className="rounded-lg bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => {
                                  onDeleteSession(s.id);
                                  setConfirmDeleteSessionId(null);
                                  setExpandedSessionId(null);
                                }}
                                className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-bold text-white"
                              >
                                Confirm Delete
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteSessionId(s.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete Session
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TOOLS & MACROS */}
      {tab === 'tools' && (
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Embedded Plate Calculator */}
          <div className="surface-card min-w-0 rounded-3xl p-4 sm:p-6">
            <PlateCalculator
              unit={preferences.unit}
              barWeightKg={preferences.barWeightKg}
              embedded
            />
          </div>

          {/* 1RM & Rep Max Percentage Table */}
          <div className="surface-card min-w-0 space-y-4 rounded-3xl p-4 sm:p-6">
            <div>
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                1RM & Load Calculator
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Estimate your max and ideal hypertrophy training weights
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-elevated rounded-xl p-3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Weight Lifted ({preferences.unit})
                </label>
                <input
                  type="number"
                  value={rmWeight}
                  onChange={(e) => setRmWeight(Math.max(0, Number(e.target.value)))}
                  className="font-mono-num mt-1 w-full bg-transparent text-2xl font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
              <div className="surface-elevated rounded-xl p-3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Reps Performed
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={rmReps}
                  onChange={(e) => setRmReps(Math.max(1, Math.min(20, Number(e.target.value))))}
                  className="font-mono-num mt-1 w-full bg-transparent text-2xl font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
            <div className="space-y-2">
              {repMaxRows.map((row) => {
                const load = Math.round(calc1RM * row.pct * 2) / 2;
                return (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="font-mono-num w-11 text-xs font-bold text-[var(--text-secondary)]">
                      {row.label}
                    </span>
                    <div className="relative h-6 flex-1 overflow-hidden rounded-lg bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-lg bg-gradient-to-r from-[#C6F135]/70 to-[#C6F135]"
                        style={{ width: `${row.pct * 100}%` }}
                      />
                      <span className="font-mono-num absolute inset-y-0 left-2.5 flex items-center text-[11px] font-bold text-[#0B0D10]">
                        {Math.round(row.pct * 100)}%
                      </span>
                    </div>
                    <span className="font-mono-num w-20 text-right text-sm font-bold text-[var(--text-primary)]">
                      {load} {preferences.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TDEE & Macro Split Planner */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 xl:col-span-2">
            <div className="grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="min-w-0 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                      Daily Calories & Bodybuilding Macros
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Dial in protein, carbs & fats for your physique phase
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="surface-elevated rounded-xl p-2.5">
                    <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      Weight ({preferences.unit})
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={displayWeight(macroWeightKg, preferences.unit, 1)}
                      onChange={(e) => setMacroWeightKg(inputToKg(Number(e.target.value), preferences.unit))}
                      className="font-mono-num mt-1 w-full bg-transparent text-base font-bold text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <div className="surface-elevated rounded-xl p-2.5">
                    <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      Height ({lenUnit})
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={toDisplayLen(macroHeightCm)}
                      onChange={(e) => setMacroHeightCm(fromDisplayLen(Number(e.target.value)))}
                      className="font-mono-num mt-1 w-full bg-transparent text-base font-bold text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <div className="surface-elevated rounded-xl p-2.5">
                    <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Age</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={macroAge}
                      onChange={(e) => setMacroAge(Number(e.target.value))}
                      className="font-mono-num mt-1 w-full bg-transparent text-base font-bold text-[var(--text-primary)] outline-none"
                    />
                  </div>
                  <div className="surface-elevated rounded-xl p-2.5">
                    <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Sex</label>
                    <select
                      value={macroSex}
                      onChange={(e) => setMacroSex(e.target.value as 'male' | 'female')}
                      className="mt-1 w-full bg-transparent text-sm font-bold text-[var(--text-primary)] outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Activity Level
                    </label>
                    <select
                      value={macroActivity}
                      onChange={(e) => setMacroActivity(Number(e.target.value))}
                      className="mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] outline-none"
                    >
                      <option value={1.375}>Light (3 days/wk)</option>
                      <option value={1.55}>Moderate (4–5 days/wk)</option>
                      <option value={1.725}>Hard (6 days/wk)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Goal Phase
                    </label>
                    <div className="mt-1 grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'lean_bulk', label: 'Bulk +300' },
                        { id: 'maintain', label: 'Maintain' },
                        { id: 'cut', label: 'Cut -450' },
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setMacroGoal(g.id as typeof macroGoal)}
                          className={`h-10 rounded-xl text-[11px] font-bold ${
                            macroGoal === g.id
                              ? 'bg-[#C6F135] text-[#0B0D10]'
                              : 'surface-elevated text-[var(--text-secondary)]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Donut visual */}
              <div className="surface-elevated flex flex-col items-center gap-5 rounded-2xl p-5 sm:flex-row">
                <div className="relative h-[176px] w-[176px] shrink-0">
                  <PieChart width={176} height={176}>
                    <Pie
                      data={macroResults.pie}
                      dataKey="value"
                      cx={88}
                      cy={88}
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {macroResults.pie.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono-num text-2xl font-extrabold text-[var(--text-primary)]">
                      {macroResults.calories}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      kcal / day
                    </span>
                  </div>
                </div>
                <div className="flex-1 space-y-2.5 w-full">
                  {macroResults.pie.map((m) => (
                    <div key={m.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: m.color }} />
                        {m.name}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                        {m.grams}g
                      </span>
                    </div>
                  ))}
                  <p className="border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    Estimated maintenance (TDEE):{' '}
                    <span className="font-mono-num font-semibold text-[var(--text-secondary)]">
                      {macroResults.tdee} kcal
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Body Check-In Modal */}
      {checkInOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
          onClick={() => setCheckInOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Log body check-in"
            className="surface-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl p-4 shadow-2xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                Log Body Check-In
              </h3>
              <button
                onClick={() => setCheckInOpen(false)}
                aria-label="Close check-in dialog"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Saving today ({toLocalDateKey()}) updates any existing entry for today.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Weight ({preferences.unit}) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inWeight}
                  onChange={(e) => setInWeight(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Body Fat (%)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inBf}
                  onChange={(e) => setInBf(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Chest ({lenUnit})</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inChest}
                  onChange={(e) => setInChest(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Arms ({lenUnit})</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inArms}
                  onChange={(e) => setInArms(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Waist ({lenUnit})</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inWaist}
                  onChange={(e) => setInWaist(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Thighs ({lenUnit})</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={inThighs}
                  onChange={(e) => setInThighs(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-bold text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveCheckIn}
              className="h-11 w-full rounded-xl bg-[#C6F135] text-sm font-bold text-[#0B0D10] hover:bg-[#d3f759]"
            >
              Save Check-In
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
