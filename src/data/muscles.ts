import type { MuscleId, MuscleMeta } from '../types';

export const MUSCLES: MuscleMeta[] = [
  { id: 'chest', label: 'Chest', shortLabel: 'Chest', group: 'Push', view: 'front', mev: 8, mavMin: 12, mavMax: 20, mrv: 24, recoveryHours: 60 },
  { id: 'front_delts', label: 'Front Delts', shortLabel: 'F. Delts', group: 'Push', view: 'front', mev: 4, mavMin: 6, mavMax: 12, mrv: 16, recoveryHours: 48 },
  { id: 'side_delts', label: 'Side Delts', shortLabel: 'S. Delts', group: 'Push', view: 'both', mev: 8, mavMin: 14, mavMax: 22, mrv: 28, recoveryHours: 40 },
  { id: 'rear_delts', label: 'Rear Delts', shortLabel: 'R. Delts', group: 'Pull', view: 'back', mev: 6, mavMin: 12, mavMax: 18, mrv: 24, recoveryHours: 40 },
  { id: 'triceps', label: 'Triceps', shortLabel: 'Triceps', group: 'Push', view: 'back', mev: 6, mavMin: 10, mavMax: 16, mrv: 22, recoveryHours: 48 },
  { id: 'lats', label: 'Lats', shortLabel: 'Lats', group: 'Pull', view: 'back', mev: 8, mavMin: 12, mavMax: 20, mrv: 26, recoveryHours: 60 },
  { id: 'upper_back', label: 'Upper Back', shortLabel: 'U. Back', group: 'Pull', view: 'back', mev: 6, mavMin: 10, mavMax: 18, mrv: 24, recoveryHours: 60 },
  { id: 'traps', label: 'Traps', shortLabel: 'Traps', group: 'Pull', view: 'both', mev: 4, mavMin: 8, mavMax: 16, mrv: 22, recoveryHours: 48 },
  { id: 'lower_back', label: 'Lower Back', shortLabel: 'L. Back', group: 'Pull', view: 'back', mev: 4, mavMin: 6, mavMax: 12, mrv: 16, recoveryHours: 72 },
  { id: 'biceps', label: 'Biceps', shortLabel: 'Biceps', group: 'Pull', view: 'front', mev: 6, mavMin: 12, mavMax: 18, mrv: 24, recoveryHours: 48 },
  { id: 'forearms', label: 'Forearms', shortLabel: 'Forearms', group: 'Pull', view: 'both', mev: 2, mavMin: 6, mavMax: 12, mrv: 18, recoveryHours: 36 },
  { id: 'abs', label: 'Abs', shortLabel: 'Abs', group: 'Core', view: 'front', mev: 4, mavMin: 8, mavMax: 16, mrv: 22, recoveryHours: 36 },
  { id: 'obliques', label: 'Obliques', shortLabel: 'Obliques', group: 'Core', view: 'front', mev: 2, mavMin: 6, mavMax: 12, mrv: 18, recoveryHours: 36 },
  { id: 'quads', label: 'Quads', shortLabel: 'Quads', group: 'Legs', view: 'front', mev: 8, mavMin: 12, mavMax: 18, mrv: 24, recoveryHours: 72 },
  { id: 'hamstrings', label: 'Hamstrings', shortLabel: 'Hams', group: 'Legs', view: 'back', mev: 6, mavMin: 10, mavMax: 16, mrv: 20, recoveryHours: 72 },
  { id: 'glutes', label: 'Glutes', shortLabel: 'Glutes', group: 'Legs', view: 'back', mev: 4, mavMin: 8, mavMax: 16, mrv: 22, recoveryHours: 66 },
  { id: 'calves', label: 'Calves', shortLabel: 'Calves', group: 'Legs', view: 'both', mev: 6, mavMin: 12, mavMax: 18, mrv: 24, recoveryHours: 40 },
];

export const MUSCLE_MAP: Record<MuscleId, MuscleMeta> = MUSCLES.reduce((acc, m) => {
  acc[m.id] = m;
  return acc;
}, {} as Record<MuscleId, MuscleMeta>);

export const PRIMARY_DISPLAY_MUSCLES: MuscleId[] = [
  'chest',
  'lats',
  'upper_back',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'abs',
  'traps',
];
