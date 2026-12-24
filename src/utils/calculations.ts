import type {
  Exercise,
  MuscleId,
  PlannedExercise,
  UserPreferences,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession,
} from '../types';
import { MUSCLE_MAP } from '../data/muscles';

export const KG_TO_LBS = 2.20462262;
export const CM_TO_IN = 0.39370079;

export function displayWeight(weightKg: number, unit: 'kg' | 'lbs', decimals = 1): number {
  const raw = unit === 'lbs' ? weightKg * KG_TO_LBS : weightKg;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

export function formatWeight(weightKg: number, unit: 'kg' | 'lbs', includeUnit = true): string {
  const val = displayWeight(weightKg, unit, 1);
  const formatted = Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatVolume(volumeKg: number, unit: 'kg' | 'lbs'): string {
  const val = unit === 'lbs' ? volumeKg * KG_TO_LBS : volumeKg;
  if (val >= 10000) return `${(val / 1000).toFixed(1)}k ${unit}`;
  return `${Math.round(val).toLocaleString()} ${unit}`;
}

export function inputToKg(inputVal: number, unit: 'kg' | 'lbs'): number {
  if (!Number.isFinite(inputVal) || inputVal < 0) return 0;
  return unit === 'lbs' ? inputVal / KG_TO_LBS : inputVal;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  return `${secs}s`;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Epley estimated 1RM formula (capped sensibly for high reps) */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + Math.min(reps, 20) / 30);
}

export function getDayOfWeekIndex(date = new Date()): number {
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  return (date.getDay() + 6) % 7;
}

/** Format a Date or ISO timestamp as local YYYY-MM-DD (avoids UTC drift) */
export function toLocalDateKey(input: Date | string = new Date()): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidImportedState(raw: unknown): raw is {
  activePlan: WorkoutPlan;
  customExercises?: Exercise[];
  sessions?: WorkoutSession[];
  bodyMetrics?: unknown[];
  preferences?: Partial<UserPreferences>;
} {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  const plan = obj.activePlan;
  if (!plan || typeof plan !== 'object') return false;
  const p = plan as Record<string, unknown>;
  if (typeof p.id !== 'string' || typeof p.name !== 'string') return false;
  if (!Array.isArray(p.days) || !Array.isArray(p.schedule)) return false;
  const validDays = p.days.every((d) => {
    if (!d || typeof d !== 'object') return false;
    const day = d as Record<string, unknown>;
    return typeof day.id === 'string' && typeof day.name === 'string' && Array.isArray(day.exercises);
  });
  if (!validDays) return false;
  const validSchedule = p.schedule.every((s) => {
    if (!s || typeof s !== 'object') return false;
    const slot = s as Record<string, unknown>;
    return typeof slot.dayOfWeek === 'number' && (slot.dayId === null || typeof slot.dayId === 'string');
  });
  if (!validSchedule) return false;
  if (obj.sessions !== undefined && !Array.isArray(obj.sessions)) return false;
  if (obj.customExercises !== undefined && !Array.isArray(obj.customExercises)) return false;
  if (obj.bodyMetrics !== undefined && !Array.isArray(obj.bodyMetrics)) return false;
  return true;
}

export const DAY_LABELS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function estimateDayMinutes(day: WorkoutDay): number {
  if (day.exercises.length === 0) return 0;
  let totalSeconds = 300; // 5 min warm-up
  for (const ex of day.exercises) {
    const setDuration = 42;
    totalSeconds += ex.sets * (setDuration + ex.restSeconds * 0.85) + 45;
  }
  return Math.max(15, Math.round(totalSeconds / 60 / 5) * 5);
}

export function countDayWorkingSets(day: WorkoutDay): number {
  return day.exercises.reduce(
    (sum, ex) => sum + ex.setTypes.filter((t) => t !== 'warmup').length,
    0
  );
}

/** Compute weekly direct (1.0) and indirect (0.5) sets per muscle across a plan */
export function computePlanWeeklyVolume(
  plan: WorkoutPlan,
  exercisesById: Map<string, Exercise>
): Record<MuscleId, { direct: number; total: number }> {
  const result = {} as Record<MuscleId, { direct: number; total: number }>;
  (Object.keys(MUSCLE_MAP) as MuscleId[]).forEach((m) => {
    result[m] = { direct: 0, total: 0 };
  });

  const dayMap = new Map(plan.days.map((d) => [d.id, d]));
  for (const slot of plan.schedule) {
    if (!slot.dayId) continue;
    const day = dayMap.get(slot.dayId);
    if (!day) continue;
    addDaySetsToMuscleMap(day.exercises, exercisesById, result);
  }
  return result;
}

export function computeDayMuscleExposure(
  day: WorkoutDay,
  exercisesById: Map<string, Exercise>
): { primary: Set<MuscleId>; secondary: Set<MuscleId> } {
  const primary = new Set<MuscleId>();
  const secondary = new Set<MuscleId>();
  for (const pe of day.exercises) {
    const ex = exercisesById.get(pe.exerciseId);
    if (!ex) continue;
    ex.primaryMuscles.forEach((m) => primary.add(m));
    ex.secondaryMuscles.forEach((m) => secondary.add(m));
  }
  primary.forEach((m) => secondary.delete(m));
  return { primary, secondary };
}

function addDaySetsToMuscleMap(
  exercises: PlannedExercise[],
  exercisesById: Map<string, Exercise>,
  target: Record<MuscleId, { direct: number; total: number }>
) {
  for (const pe of exercises) {
    const ex = exercisesById.get(pe.exerciseId);
    if (!ex) continue;
    const workingCount = pe.setTypes.filter((t) => t !== 'warmup').length;
    ex.primaryMuscles.forEach((m) => {
      target[m].direct += workingCount;
      target[m].total += workingCount;
    });
    ex.secondaryMuscles.forEach((m) => {
      target[m].total += workingCount * 0.5;
    });
  }
}

export interface MuscleRecoveryInfo {
  muscleId: MuscleId;
  recoveryPct: number; // 0..100
  status: 'fresh' | 'ready' | 'recovering' | 'fatigued';
  lastTrainedIso: string | null;
  hoursSince: number | null;
  weeklySets: number;
}

export function computeMuscleRecovery(
  sessions: WorkoutSession[],
  exercisesById: Map<string, Exercise>,
  nowMs = Date.now()
): Record<MuscleId, MuscleRecoveryInfo> {
  const lastTrained = new Map<MuscleId, { ms: number; iso: string; load: number }>();
  const weeklySets = new Map<MuscleId, number>();
  const sevenDaysAgo = nowMs - 7 * 24 * 3600 * 1000;

  for (const session of sessions) {
    const sMs = new Date(session.completedAt).getTime();
    for (const le of session.exercises) {
      const ex = exercisesById.get(le.exerciseId);
      if (!ex) continue;
      const doneWorking = le.sets.filter((s) => s.completed && s.type !== 'warmup').length;
      if (doneWorking === 0) continue;

      if (sMs >= sevenDaysAgo) {
        ex.primaryMuscles.forEach((m) => {
          weeklySets.set(m, (weeklySets.get(m) ?? 0) + doneWorking);
        });
        ex.secondaryMuscles.forEach((m) => {
          weeklySets.set(m, (weeklySets.get(m) ?? 0) + doneWorking * 0.5);
        });
      }

      const updateLast = (m: MuscleId, factor: number) => {
        const prev = lastTrained.get(m);
        if (!prev || sMs > prev.ms) {
          lastTrained.set(m, { ms: sMs, iso: session.completedAt, load: doneWorking * factor });
        } else if (prev.ms === sMs) {
          prev.load += doneWorking * factor;
        }
      };

      ex.primaryMuscles.forEach((m) => updateLast(m, 1));
      ex.secondaryMuscles.forEach((m) => updateLast(m, 0.5));
    }
  }

  const out = {} as Record<MuscleId, MuscleRecoveryInfo>;
  (Object.keys(MUSCLE_MAP) as MuscleId[]).forEach((m) => {
    const meta = MUSCLE_MAP[m];
    const entry = lastTrained.get(m);
    const sets = Math.round((weeklySets.get(m) ?? 0) * 10) / 10;
    if (!entry) {
      out[m] = {
        muscleId: m,
        recoveryPct: 100,
        status: 'fresh',
        lastTrainedIso: null,
        hoursSince: null,
        weeklySets: sets,
      };
      return;
    }
    const hoursSince = Math.max(0, (nowMs - entry.ms) / 3600000);
    // Slightly extend recovery if session volume was very high
    const volumeFactor = Math.min(1.4, Math.max(0.75, 0.75 + entry.load * 0.06));
    const requiredHours = meta.recoveryHours * volumeFactor;
    const pct = Math.min(100, Math.round((hoursSince / requiredHours) * 100));
    let status: MuscleRecoveryInfo['status'] = 'ready';
    if (pct < 45) status = 'fatigued';
    else if (pct < 82) status = 'recovering';
    else status = 'ready';

    out[m] = {
      muscleId: m,
      recoveryPct: pct,
      status,
      lastTrainedIso: entry.iso,
      hoursSince,
      weeklySets: sets,
    };
  });
  return out;
}

export function getLastExercisePerformance(
  exerciseId: string,
  sessions: WorkoutSession[]
): { date: string; sets: { weightKg: number; reps: number; type: string; rir?: number }[] } | null {
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );
  for (const s of sorted) {
    const match = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (match) {
      const done = match.sets.filter((st) => st.completed);
      if (done.length > 0) {
        return {
          date: s.completedAt,
          sets: done.map((st) => ({
            weightKg: st.weightKg,
            reps: st.reps,
            type: st.type,
            rir: st.rir,
          })),
        };
      }
    }
  }
  return null;
}

export function getBestExercise1RM(exerciseId: string, sessions: WorkoutSession[]): number {
  let best = 0;
  for (const s of sessions) {
    const match = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    for (const st of match.sets) {
      if (st.completed && st.type !== 'warmup') {
        const est = estimate1RM(st.weightKg, st.reps);
        if (est > best) best = est;
      }
    }
  }
  return best;
}

export function getExerciseHistory(
  exerciseId: string,
  sessions: WorkoutSession[]
): Array<{
  dateLabel: string;
  isoDate: string;
  topWeightKg: number;
  best1RMKg: number;
  volumeKg: number;
  bestReps: number;
}> {
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );
  const points: Array<{
    dateLabel: string;
    isoDate: string;
    topWeightKg: number;
    best1RMKg: number;
    volumeKg: number;
    bestReps: number;
  }> = [];

  for (const s of sorted) {
    const match = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const working = match.sets.filter((st) => st.completed && st.type !== 'warmup');
    if (working.length === 0) continue;
    let topWeight = 0;
    let best1RM = 0;
    let volume = 0;
    let bestReps = 0;
    for (const st of working) {
      if (st.weightKg > topWeight) {
        topWeight = st.weightKg;
        bestReps = st.reps;
      }
      const est = estimate1RM(st.weightKg, st.reps);
      if (est > best1RM) best1RM = est;
      volume += st.weightKg * st.reps;
    }
    const d = new Date(s.completedAt);
    points.push({
      dateLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      isoDate: s.completedAt,
      topWeightKg: Math.round(topWeight * 10) / 10,
      best1RMKg: Math.round(best1RM * 10) / 10,
      volumeKg: Math.round(volume),
      bestReps,
    });
  }
  return points;
}

export function getStreakWeeks(sessions: WorkoutSession[]): { dayStreak: number; sessionsThisWeek: number } {
  const now = new Date();
  const startOfWeek = new Date(now);
  const diff = getDayOfWeekIndex(now);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - diff);

  const sessionsThisWeek = sessions.filter(
    (s) => new Date(s.completedAt).getTime() >= startOfWeek.getTime()
  ).length;

  let dayStreak = 0;
  // Consecutive logged training days counting back (allow rest gaps <= 3 days)
  const daySet = new Set(sessions.map((s) => toLocalDateKey(s.completedAt)));
  if (daySet.size > 0) {
    const ordered = [...daySet].sort().reverse();
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    const mostRecent = new Date(ordered[0] + 'T00:00:00');
    const gapDays = Math.floor((cursor.getTime() - mostRecent.getTime()) / 86400000);
    if (gapDays <= 2) {
      dayStreak = 1;
      for (let i = 1; i < ordered.length; i++) {
        const prev = new Date(ordered[i - 1] + 'T00:00:00');
        const curr = new Date(ordered[i] + 'T00:00:00');
        const diffDays = Math.floor((prev.getTime() - curr.getTime()) / 86400000);
        if (diffDays <= 3) dayStreak++;
        else break;
      }
    }
  }
  return { dayStreak, sessionsThisWeek };
}

export interface PlateSpec {
  weight: number;
  color: string;
  heightPct: number;
  widthPx: number;
  labelColor: string;
}

export const KG_PLATES: PlateSpec[] = [
  { weight: 25, color: '#DC2626', heightPct: 100, widthPx: 18, labelColor: '#fff' },
  { weight: 20, color: '#2563EB', heightPct: 96, widthPx: 16, labelColor: '#fff' },
  { weight: 15, color: '#EAB308', heightPct: 84, widthPx: 14, labelColor: '#111' },
  { weight: 10, color: '#16A34A', heightPct: 72, widthPx: 13, labelColor: '#fff' },
  { weight: 5, color: '#F1F5F9', heightPct: 58, widthPx: 11, labelColor: '#111' },
  { weight: 2.5, color: '#334155', heightPct: 48, widthPx: 10, labelColor: '#fff' },
  { weight: 1.25, color: '#94A3B8', heightPct: 38, widthPx: 8, labelColor: '#111' },
];

export const LBS_PLATES: PlateSpec[] = [
  { weight: 45, color: '#2563EB', heightPct: 100, widthPx: 18, labelColor: '#fff' },
  { weight: 35, color: '#EAB308', heightPct: 90, widthPx: 15, labelColor: '#111' },
  { weight: 25, color: '#16A34A', heightPct: 78, widthPx: 14, labelColor: '#fff' },
  { weight: 10, color: '#F1F5F9', heightPct: 62, widthPx: 12, labelColor: '#111' },
  { weight: 5, color: '#DC2626', heightPct: 50, widthPx: 10, labelColor: '#fff' },
  { weight: 2.5, color: '#475569', heightPct: 40, widthPx: 9, labelColor: '#fff' },
];

export function calculatePlatesPerSide(
  totalWeight: number,
  barWeight: number,
  unit: 'kg' | 'lbs'
): { plates: PlateSpec[]; remainder: number } {
  const catalog = unit === 'kg' ? KG_PLATES : LBS_PLATES;
  let perSide = Math.max(0, (totalWeight - barWeight) / 2);
  const plates: PlateSpec[] = [];
  for (const spec of catalog) {
    while (perSide + 0.001 >= spec.weight) {
      plates.push(spec);
      perSide -= spec.weight;
    }
  }
  return { plates, remainder: Math.round(perSide * 100) / 100 };
}

export function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [659.25, 880]; // E5 -> A5 crisp gym ping
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // Ignore autoplay errors
  }
}

export function getCategoryImage(category: string): string {
  switch (category) {
    case 'push':
      return '/images/split-push.jpg';
    case 'pull':
      return '/images/split-pull.jpg';
    case 'legs':
      return '/images/split-legs.jpg';
    case 'upper':
    case 'arms':
    case 'full':
      return '/images/split-arms.jpg';
    default:
      return '/images/hero-gym.jpg';
  }
}

export function getDefaultPreferences(): UserPreferences {
  return {
    unit: 'kg',
    theme: 'dark',
    soundEnabled: true,
    defaultRestSeconds: 120,
    barWeightKg: 20,
    goal: 'lean_bulk',
    userName: 'Athlete',
    sampleDataDismissed: false,
  };
}
