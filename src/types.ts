export type MuscleId =
  | 'chest'
  | 'lats'
  | 'upper_back'
  | 'traps'
  | 'lower_back'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export interface MuscleMeta {
  id: MuscleId;
  label: string;
  shortLabel: string;
  group: 'Push' | 'Pull' | 'Legs' | 'Core';
  view: 'front' | 'back' | 'both';
  /** Weekly direct set landmarks inspired by hypertrophy science */
  mev: number;
  mavMin: number;
  mavMax: number;
  mrv: number;
  /** Typical full recovery window in hours after a hard session */
  recoveryHours: number;
}

export type Equipment =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'EZ Bar'
  | 'Smith Machine';

export type MovementPattern =
  | 'Horizontal Push'
  | 'Vertical Push'
  | 'Horizontal Pull'
  | 'Vertical Pull'
  | 'Squat'
  | 'Hinge'
  | 'Lunge'
  | 'Isolation'
  | 'Core';

export type SetType = 'warmup' | 'working' | 'drop' | 'failure';

export type DayCategory = 'push' | 'pull' | 'legs' | 'upper' | 'arms' | 'full' | 'rest';

export interface Exercise {
  id: string;
  name: string;
  equipment: Equipment;
  pattern: MovementPattern;
  tier: 'S' | 'A' | 'B';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  tempo: string;
  defaultRestSeconds: number;
  defaultRepRange: string;
  cues: string[];
  mistakes: string[];
  proTip: string;
  isCustom?: boolean;
}

export interface PlannedExercise {
  id: string;
  exerciseId: string;
  sets: number;
  setTypes: SetType[];
  repRange: string;
  targetRir: number;
  restSeconds: number;
  notes?: string;
  supersetGroup?: string;
}

export interface WorkoutDay {
  id: string;
  name: string;
  subtitle: string;
  category: DayCategory;
  exercises: PlannedExercise[];
}

export interface ScheduleSlot {
  /** 0 = Mon, 1 = Tue, ..., 6 = Sun */
  dayOfWeek: number;
  dayId: string | null;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  daysPerWeek: number;
  goal: 'Hypertrophy' | 'Strength & Size' | 'Body Recomp' | 'Foundation';
  schedule: ScheduleSlot[];
  days: WorkoutDay[];
  isTemplate?: boolean;
}

export interface LoggedSet {
  id: string;
  type: SetType;
  weightKg: number;
  reps: number;
  rir?: number;
  completed: boolean;
  isPR?: boolean;
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  targetRepRange?: string;
  targetRir?: number;
  restSeconds?: number;
  notes?: string;
  supersetGroup?: string;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: string;
  planId: string;
  planName: string;
  dayId: string;
  dayName: string;
  category: DayCategory;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  exercises: LoggedExercise[];
  totalVolumeKg: number;
  workingSets: number;
  prCount: number;
}

export interface ActiveWorkout {
  id: string;
  planId: string;
  planName: string;
  dayId: string;
  dayName: string;
  category: DayCategory;
  startedAt: string;
  exercises: LoggedExercise[];
  currentExerciseIndex: number;
}

export interface BodyMetricEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  armsCm?: number;
  waistCm?: number;
  thighsCm?: number;
  shouldersCm?: number;
  calvesCm?: number;
  note?: string;
}

export interface UserPreferences {
  unit: 'kg' | 'lbs';
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  defaultRestSeconds: number;
  barWeightKg: number;
  goal: 'lean_bulk' | 'cut' | 'maintain';
  userName: string;
  sampleDataDismissed?: boolean;
}

export type AppView = 'dashboard' | 'plans' | 'exercises' | 'progress';
