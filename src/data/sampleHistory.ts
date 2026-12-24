import type { BodyMetricEntry, LoggedExercise, WorkoutSession } from '../types';
import { toLocalDateKey } from '../utils/calculations';

function daysAgoDate(daysAgo: number, hour = 18): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d;
}

function daysAgoIso(daysAgo: number, hour = 18): string {
  return daysAgoDate(daysAgo, hour).toISOString();
}

function makeEx(
  id: string,
  exerciseId: string,
  sets: Array<[number, number, ('working' | 'warmup')?]>
): LoggedExercise {
  return {
    id,
    exerciseId,
    sets: sets.map(([weightKg, reps, type = 'working'], idx) => ({
      id: `${id}-s${idx}`,
      type,
      weightKg,
      reps,
      rir: type === 'warmup' ? 4 : 1,
      completed: true,
    })),
  };
}

function buildSession(
  id: string,
  daysAgo: number,
  dayId: string,
  dayName: string,
  category: WorkoutSession['category'],
  durationMin: number,
  exercises: LoggedExercise[],
  prCount = 0
): WorkoutSession {
  const startedMs = new Date(daysAgoIso(daysAgo, 18)).getTime();
  const completedMs = startedMs + durationMin * 60 * 1000;
  let totalVolumeKg = 0;
  let workingSets = 0;
  for (const ex of exercises) {
    for (const s of ex.sets) {
      if (s.completed && s.type !== 'warmup') {
        totalVolumeKg += s.weightKg * s.reps;
        workingSets += 1;
      }
    }
  }
  return {
    id,
    planId: 'ppl-6',
    planName: 'Push / Pull / Legs (6-Day)',
    dayId,
    dayName,
    category,
    startedAt: new Date(startedMs).toISOString(),
    completedAt: new Date(completedMs).toISOString(),
    durationSeconds: durationMin * 60,
    exercises,
    totalVolumeKg: Math.round(totalVolumeKg),
    workingSets,
    prCount,
  };
}

/** Realistic 6-week progressive overload sample data */
export function generateSampleSessions(): WorkoutSession[] {
  return [
    // Week -5
    buildSession('s-1', 35, 'ppl-push-a', 'Push A', 'push', 62, [
      makeEx('e1', 'barbell-bench-press', [[40, 10, 'warmup'], [60, 5, 'warmup'], [75, 8], [75, 7], [72.5, 8]]),
      makeEx('e2', 'incline-dumbbell-press', [[24, 10], [24, 9], [22, 10]]),
      makeEx('e3', 'cable-chest-flye', [[12.5, 14], [12.5, 13], [12.5, 12]]),
      makeEx('e4', 'seated-db-shoulder-press', [[20, 10], [20, 9], [20, 8]]),
      makeEx('e5', 'cable-lateral-raise', [[7.5, 15], [7.5, 14], [7.5, 13], [7.5, 12]]),
      makeEx('e6', 'overhead-cable-tricep-ext', [[20, 13], [20, 12], [20, 11]]),
    ]),
    buildSession('s-2', 33, 'ppl-pull-a', 'Pull A', 'pull', 64, [
      makeEx('e7', 'weighted-pull-up', [[0, 6, 'warmup'], [10, 8], [10, 7], [10, 6]]),
      makeEx('e8', 'chest-supported-row', [[50, 11], [50, 10], [50, 10]]),
      makeEx('e9', 'seated-cable-row', [[55, 12], [55, 11], [55, 10]]),
      makeEx('e10', 'face-pull', [[20, 18], [20, 16], [20, 15]]),
      makeEx('e11', 'incline-db-curl', [[12, 11], [12, 10], [12, 9]]),
      makeEx('e12', 'hammer-curl', [[14, 12], [14, 11], [14, 10]]),
    ]),
    buildSession('s-3', 31, 'ppl-legs-a', 'Legs A', 'legs', 68, [
      makeEx('e13', 'barbell-back-squat', [[60, 8, 'warmup'], [80, 5, 'warmup'], [100, 7], [100, 7], [100, 6]]),
      makeEx('e14', 'romanian-deadlift', [[60, 8, 'warmup'], [85, 10], [85, 9], [85, 9]]),
      makeEx('e15', 'leg-extension', [[45, 14], [45, 13], [45, 12]]),
      makeEx('e16', 'seated-leg-curl', [[40, 13], [40, 12], [40, 11]]),
      makeEx('e17', 'standing-calf-raise', [[70, 15], [70, 14], [70, 14], [70, 13]]),
      makeEx('e18', 'cable-crunch', [[27.5, 15], [27.5, 14], [27.5, 12]]),
    ]),
    // Week -4
    buildSession('s-4', 28, 'ppl-push-a', 'Push A', 'push', 63, [
      makeEx('e19', 'barbell-bench-press', [[40, 10, 'warmup'], [60, 5, 'warmup'], [77.5, 8], [77.5, 7], [75, 7]]),
      makeEx('e20', 'incline-dumbbell-press', [[26, 9], [26, 8], [24, 9]]),
      makeEx('e21', 'cable-chest-flye', [[12.5, 15], [12.5, 14], [12.5, 13]]),
      makeEx('e22', 'seated-db-shoulder-press', [[22, 9], [22, 8], [20, 9]]),
      makeEx('e23', 'cable-lateral-raise', [[7.5, 16], [7.5, 15], [7.5, 14], [7.5, 13]]),
      makeEx('e24', 'overhead-cable-tricep-ext', [[22.5, 12], [22.5, 11], [22.5, 10]]),
    ], 1),
    buildSession('s-5', 26, 'ppl-pull-a', 'Pull A', 'pull', 61, [
      makeEx('e25', 'weighted-pull-up', [[0, 6, 'warmup'], [12.5, 7], [12.5, 7], [10, 8]]),
      makeEx('e26', 'chest-supported-row', [[55, 10], [55, 10], [55, 9]]),
      makeEx('e27', 'seated-cable-row', [[57.5, 12], [57.5, 11], [57.5, 10]]),
      makeEx('e28', 'face-pull', [[22.5, 17], [22.5, 16], [22.5, 15]]),
      makeEx('e29', 'incline-db-curl', [[12, 12], [12, 11], [12, 10]]),
      makeEx('e30', 'hammer-curl', [[14, 13], [14, 12], [14, 11]]),
    ]),
    buildSession('s-6', 24, 'ppl-legs-a', 'Legs A', 'legs', 70, [
      makeEx('e31', 'barbell-back-squat', [[60, 8, 'warmup'], [80, 5, 'warmup'], [105, 7], [105, 6], [102.5, 7]]),
      makeEx('e32', 'romanian-deadlift', [[60, 8, 'warmup'], [90, 9], [90, 9], [90, 8]]),
      makeEx('e33', 'leg-extension', [[50, 13], [50, 12], [50, 12]]),
      makeEx('e34', 'seated-leg-curl', [[42.5, 13], [42.5, 12], [42.5, 11]]),
      makeEx('e35', 'standing-calf-raise', [[75, 14], [75, 14], [75, 13], [75, 12]]),
    ], 1),
    // Week -3
    buildSession('s-7', 21, 'ppl-push-a', 'Push A', 'push', 65, [
      makeEx('e36', 'barbell-bench-press', [[40, 10, 'warmup'], [60, 5, 'warmup'], [80, 7], [80, 7], [77.5, 8]]),
      makeEx('e37', 'incline-dumbbell-press', [[26, 10], [26, 9], [26, 8]]),
      makeEx('e38', 'cable-chest-flye', [[15, 13], [15, 12], [15, 12]]),
      makeEx('e39', 'seated-db-shoulder-press', [[22, 10], [22, 9], [22, 9]]),
      makeEx('e40', 'cable-lateral-raise', [[10, 12], [10, 12], [7.5, 15], [7.5, 14]]),
      makeEx('e41', 'overhead-cable-tricep-ext', [[22.5, 14], [22.5, 13], [22.5, 12]]),
    ], 2),
    buildSession('s-8', 19, 'ppl-pull-b', 'Pull B', 'pull', 64, [
      makeEx('e42', 'barbell-row', [[50, 8, 'warmup'], [70, 9], [70, 8], [70, 8]]),
      makeEx('e43', 'lat-pulldown', [[60, 11], [60, 10], [60, 10]]),
      makeEx('e44', 'single-arm-db-row', [[30, 11], [30, 10], [30, 10]]),
      makeEx('e45', 'reverse-pec-deck', [[35, 15], [35, 14], [35, 13]]),
      makeEx('e46', 'bayesian-cable-curl', [[12.5, 14], [12.5, 13], [12.5, 12]]),
    ]),
    buildSession('s-9', 16, 'ppl-legs-b', 'Legs B', 'legs', 66, [
      makeEx('e47', 'hack-squat', [[60, 8, 'warmup'], [100, 10], [100, 9], [100, 9]]),
      makeEx('e48', 'hip-thrust', [[90, 11], [90, 10], [90, 10]]),
      makeEx('e49', 'bulgarian-split-squat', [[18, 10], [18, 10], [18, 9]]),
      makeEx('e50', 'lying-leg-curl', [[37.5, 13], [37.5, 12], [37.5, 11]]),
      makeEx('e51', 'seated-calf-raise', [[40, 16], [40, 15], [40, 14], [40, 14]]),
    ], 1),
    // Week -2
    buildSession('s-10', 14, 'ppl-push-a', 'Push A', 'push', 64, [
      makeEx('e52', 'barbell-bench-press', [[40, 10, 'warmup'], [65, 5, 'warmup'], [82.5, 7], [82.5, 6], [80, 7]]),
      makeEx('e53', 'incline-dumbbell-press', [[28, 9], [28, 8], [26, 9]]),
      makeEx('e54', 'cable-chest-flye', [[15, 14], [15, 13], [15, 12]]),
      makeEx('e55', 'seated-db-shoulder-press', [[24, 9], [24, 8], [22, 9]]),
      makeEx('e56', 'cable-lateral-raise', [[10, 14], [10, 13], [10, 12], [7.5, 16]]),
      makeEx('e57', 'overhead-cable-tricep-ext', [[25, 12], [25, 11], [25, 10]]),
    ], 1),
    buildSession('s-11', 12, 'ppl-pull-a', 'Pull A', 'pull', 62, [
      makeEx('e58', 'weighted-pull-up', [[0, 6, 'warmup'], [15, 7], [15, 6], [12.5, 7]]),
      makeEx('e59', 'chest-supported-row', [[60, 10], [60, 9], [57.5, 10]]),
      makeEx('e60', 'seated-cable-row', [[60, 12], [60, 11], [60, 10]]),
      makeEx('e61', 'face-pull', [[22.5, 18], [22.5, 17], [22.5, 16]]),
      makeEx('e62', 'incline-db-curl', [[14, 10], [14, 9], [12, 11]]),
      makeEx('e63', 'hammer-curl', [[16, 11], [16, 10], [14, 12]]),
    ], 1),
    buildSession('s-12', 10, 'ppl-legs-a', 'Legs A', 'legs', 69, [
      makeEx('e64', 'barbell-back-squat', [[60, 8, 'warmup'], [85, 5, 'warmup'], [107.5, 7], [107.5, 7], [105, 8]]),
      makeEx('e65', 'romanian-deadlift', [[65, 8, 'warmup'], [95, 9], [95, 8], [95, 8]]),
      makeEx('e66', 'leg-extension', [[52.5, 14], [52.5, 13], [52.5, 12]]),
      makeEx('e67', 'seated-leg-curl', [[45, 13], [45, 12], [45, 11]]),
      makeEx('e68', 'standing-calf-raise', [[80, 14], [80, 13], [80, 13], [80, 12]]),
    ], 1),
    // Recent week (makes recovery body map super visual!)
    buildSession('s-13', 6, 'ppl-push-a', 'Push A', 'push', 64, [
      makeEx('e69', 'barbell-bench-press', [[40, 10, 'warmup'], [65, 5, 'warmup'], [85, 6], [85, 6], [80, 8]]),
      makeEx('e70', 'incline-dumbbell-press', [[28, 10], [28, 9], [28, 8]]),
      makeEx('e71', 'cable-chest-flye', [[15, 15], [15, 14], [15, 13]]),
      makeEx('e72', 'seated-db-shoulder-press', [[24, 10], [24, 9], [24, 8]]),
      makeEx('e73', 'cable-lateral-raise', [[10, 15], [10, 14], [10, 13], [10, 12]]),
      makeEx('e74', 'overhead-cable-tricep-ext', [[25, 13], [25, 12], [25, 12]]),
    ], 2),
    buildSession('s-14', 4, 'ppl-pull-a', 'Pull A', 'pull', 63, [
      makeEx('e75', 'weighted-pull-up', [[0, 6, 'warmup'], [15, 8], [15, 7], [15, 7]]),
      makeEx('e76', 'chest-supported-row', [[62.5, 10], [62.5, 9], [60, 11]]),
      makeEx('e77', 'seated-cable-row', [[62.5, 12], [62.5, 11], [62.5, 10]]),
      makeEx('e78', 'face-pull', [[25, 18], [25, 16], [25, 16]]),
      makeEx('e79', 'incline-db-curl', [[14, 11], [14, 10], [14, 9]]),
      makeEx('e80', 'hammer-curl', [[16, 12], [16, 11], [16, 10]]),
    ], 1),
    buildSession('s-15', 1, 'ppl-legs-a', 'Legs A', 'legs', 71, [
      makeEx('e81', 'barbell-back-squat', [[60, 8, 'warmup'], [90, 5, 'warmup'], [110, 7], [110, 6], [105, 8]]),
      makeEx('e82', 'romanian-deadlift', [[65, 8, 'warmup'], [100, 9], [100, 8], [95, 9]]),
      makeEx('e83', 'leg-extension', [[55, 14], [55, 13], [55, 12]]),
      makeEx('e84', 'seated-leg-curl', [[47.5, 13], [47.5, 12], [47.5, 11]]),
      makeEx('e85', 'standing-calf-raise', [[85, 14], [85, 13], [85, 12], [85, 12]]),
      makeEx('e86', 'cable-crunch', [[32.5, 14], [32.5, 13], [32.5, 12]]),
    ], 2),
  ];
}

export function generateSampleBodyMetrics(): BodyMetricEntry[] {
  const mk = (daysAgo: number, weightKg: number, bf: number, chest: number, arms: number, waist: number, thighs: number) => ({
    id: `bm-${daysAgo}`,
    date: toLocalDateKey(daysAgoDate(daysAgo, 8)),
    weightKg,
    bodyFatPct: bf,
    chestCm: chest,
    armsCm: arms,
    waistCm: waist,
    thighsCm: thighs,
    shouldersCm: chest + 18,
  });
  return [
    mk(42, 74.2, 15.1, 101.0, 36.2, 81.5, 58.2),
    mk(35, 74.6, 14.9, 101.4, 36.5, 81.3, 58.6),
    mk(28, 75.0, 14.8, 101.8, 36.8, 81.2, 59.0),
    mk(21, 75.4, 14.6, 102.2, 37.0, 81.0, 59.4),
    mk(14, 75.9, 14.5, 102.8, 37.3, 81.0, 59.8),
    mk(7, 76.3, 14.4, 103.3, 37.6, 80.9, 60.2),
    mk(1, 76.8, 14.2, 103.8, 37.9, 80.8, 60.6),
  ];
}
