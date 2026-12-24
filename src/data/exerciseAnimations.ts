import type { Exercise } from '../types';

export interface Vec2 {
  x: number;
  y: number;
}

export type HighlightPart =
  | 'torso'
  | 'chest'
  | 'back'
  | 'abs'
  | 'shoulder'
  | 'upperArm'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'glute'
  | 'thigh'
  | 'hamstring'
  | 'calf';

export type PropType =
  | 'none'
  | 'barbell'
  | 'barbell-small'
  | 'ez-bar'
  | 'dumbbell'
  | 'dumbbell-pair'
  | 'cable-handle'
  | 'cable-rope'
  | 'weight-belt'
  | 'wheel'
  | 'pullup-handle'
  | 'lat-bar';

export type EquipmentScene =
  | 'floor'
  | 'bench-flat'
  | 'bench-incline'
  | 'bench-vertical'
  | 'smith-incline'
  | 'rack-squat'
  | 'pullup-bar'
  | 'dip-bars'
  | 'hyper-bench'
  | 'cable-high-side'
  | 'cable-low-side'
  | 'cable-mid-side'
  | 'cable-overhead-side'
  | 'cable-dual-front'
  | 'cable-side-front'
  | 'cable-woodchop-front'
  | 'lat-pulldown-front'
  | 'seated-row'
  | 'machine-chest'
  | 'machine-row'
  | 'machine-pecdeck'
  | 'machine-hack'
  | 'machine-legpress'
  | 'machine-legext'
  | 'machine-legcurl-seated'
  | 'machine-legcurl-lying'
  | 'machine-calf-standing'
  | 'machine-calf-seated';

/** Full articulated pose in 360×240 studio stage */
export interface Pose {
  head: Vec2;
  shoulder: Vec2;
  hip: Vec2;
  elbow: Vec2;
  wrist: Vec2;
  knee: Vec2;
  ankle: Vec2;
  /** Optional explicit foot tip for calf raises, thrusts, lunges */
  toe?: Vec2;
  /** Optional second limb for front/back views or split stances */
  shoulderR?: Vec2;
  elbowR?: Vec2;
  wristR?: Vec2;
  kneeR?: Vec2;
  ankleR?: Vec2;
  /** Optional prop anchor (defaults to wrist) */
  prop?: Vec2;
  /** Optional secondary prop anchor (e.g. moving lever arm or sled) */
  propExtra?: Vec2;
}

export interface ExerciseAnimationSpec {
  view: 'side' | 'front' | 'back';
  scene: EquipmentScene;
  prop: PropType;
  /** Where steel cable originates if scene has a cable */
  cableAnchor?: Vec2;
  cableAnchorR?: Vec2;
  /** Three keyframe positions: [start, mid/stretch, peak/end] */
  poses: [Pose, Pose, Pose];
  /** Labels shown under each step scrubber pill */
  phaseLabels: [string, string, string];
  /** Actionable posture cues displayed live during each phase */
  phaseCues: [string, string, string];
  /** Which anatomical segments glow electric volt */
  highlights: HighlightPart[];
  /** Optional subtle dashed SVG path showing intended motion trajectory */
  motionPath?: string;
  /** Optional label drawn cleanly near the stage (e.g. "30°") */
  angleHint?: { text: string; x: number; y: number };
  /** Cycle timing in seconds: [phase0->1, hold1, phase1->2, hold2] */
  timing?: [number, number, number, number];
  /** If true, body is shown facing backward (rear delts) */
  rearView?: boolean;
}

/** Helper to keep mirrored front-view poses ultra-clean & symmetrical */
function frontStanding(
  elbowL: Vec2,
  wristL: Vec2,
  elbowR: Vec2,
  wristR: Vec2,
  shoulderY = 82,
  hipY = 136,
  kneeY = 172,
  ankleY = 205
): Pose {
  return {
    head: { x: 180, y: shoulderY - 22 },
    shoulder: { x: 158, y: shoulderY },
    shoulderR: { x: 202, y: shoulderY },
    hip: { x: 168, y: hipY },
    elbow: elbowL,
    wrist: wristL,
    elbowR,
    wristR,
    knee: { x: 164, y: kneeY },
    ankle: { x: 160, y: ankleY },
    kneeR: { x: 196, y: kneeY },
    ankleR: { x: 200, y: ankleY },
  };
}

function mirrorFront(
  elbowXOff: number,
  elbowY: number,
  wristXOff: number,
  wristY: number,
  shoulderY = 82,
  hipY = 136,
  extra?: Partial<Pose>
): Pose {
  return {
    ...frontStanding(
      { x: 180 - elbowXOff, y: elbowY },
      { x: 180 - wristXOff, y: wristY },
      { x: 180 + elbowXOff, y: elbowY },
      { x: 180 + wristXOff, y: wristY },
      shoulderY,
      hipY
    ),
    ...extra,
  };
}

/** Helper for flat bench supine side view (head left, feet right) */
function benchFlatPose(elbow: Vec2, wrist: Vec2, closeGrip = false): Pose {
  return {
    head: { x: 112, y: 138 },
    shoulder: { x: 135, y: 141 },
    hip: { x: 192, y: 144 },
    elbow,
    wrist,
    knee: { x: 235, y: 154 },
    ankle: { x: 242, y: 204 },
    prop: wrist,
    propExtra: closeGrip ? { x: wrist.x, y: wrist.y - 2 } : undefined,
  };
}

/** Helper for 30° incline bench side view */
function benchInclinePose(elbow: Vec2, wrist: Vec2, seatBack?: number): Pose {
  const steep = seatBack ?? 0; // 0 = 30deg incline chest, 1 = 75deg shoulder
  const sX = 148 + steep * 6;
  const sY = 121 - steep * 22;
  const hX = 144 + steep * 12;
  const hY = 98 - steep * 23;
  return {
    head: { x: hX, y: hY },
    shoulder: { x: sX, y: sY },
    hip: { x: 196, y: 152 },
    elbow,
    wrist,
    knee: { x: 238, y: 159 },
    ankle: { x: 244, y: 204 },
    prop: wrist,
  };
}

/** Helper for barbell/DB squat side view */
function squatPose(
  hip: Vec2,
  shoulder: Vec2,
  knee: Vec2,
  elbow: Vec2,
  wrist: Vec2
): Pose {
  return {
    head: { x: shoulder.x + 6, y: shoulder.y - 21 },
    shoulder,
    hip,
    elbow,
    wrist,
    knee,
    ankle: { x: 184, y: 204 },
    prop: { x: shoulder.x - 4, y: shoulder.y - 2 },
  };
}

export const EXERCISE_ANIMATIONS: Record<string, ExerciseAnimationSpec> = {
  // ====================== CHEST ======================
  'barbell-bench-press': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'barbell',
    poses: [
      benchFlatPose({ x: 140, y: 108 }, { x: 138, y: 74 }),
      benchFlatPose({ x: 152, y: 154 }, { x: 146, y: 122 }),
      benchFlatPose({ x: 140, y: 108 }, { x: 138, y: 74 }),
    ],
    phaseLabels: ['Lockout', 'Touch Chest', 'Drive Up'],
    phaseCues: [
      'Retract shoulder blades hard into pad; stack bar straight over shoulders.',
      'Control down 3s with elbows tucked ~45° — pause gently at lower chest.',
      'Press forcefully back and slightly up toward the rack uprights.',
    ],
    highlights: ['chest', 'triceps', 'shoulder'],
    motionPath: 'M 138 74 L 146 122',
    timing: [2.4, 0.9, 1.0, 0.5],
  },

  'incline-dumbbell-press': {
    view: 'side',
    scene: 'bench-incline',
    prop: 'dumbbell',
    poses: [
      benchInclinePose({ x: 162, y: 92 }, { x: 166, y: 60 }),
      benchInclinePose({ x: 148, y: 142 }, { x: 164, y: 112 }),
      benchInclinePose({ x: 162, y: 92 }, { x: 166, y: 60 }),
    ],
    phaseLabels: ['Top Stack', 'Deep Stretch', 'Press Up'],
    phaseCues: [
      'Keep upper back pinned against the 30° bench; wrists stacked above elbows.',
      'Lower dumbbells deep beside your upper chest for maximum pec stretch.',
      'Drive upward and slightly inward without clanking weights at the top.',
    ],
    highlights: ['chest', 'shoulder', 'triceps'],
    motionPath: 'M 166 60 L 164 112',
    angleHint: { text: '30°', x: 118, y: 152 },
    timing: [2.4, 0.9, 1.0, 0.5],
  },

  'cable-chest-flye': {
    view: 'front',
    scene: 'cable-dual-front',
    prop: 'cable-handle',
    cableAnchor: { x: 46, y: 44 },
    cableAnchorR: { x: 314, y: 44 },
    poses: [
      mirrorFront(58, 86, 86, 88),
      mirrorFront(42, 108, 42, 128),
      mirrorFront(58, 86, 86, 88),
    ],
    phaseLabels: ['Wide Stretch', 'Cross & Squeeze', 'Return Slow'],
    phaseCues: [
      'Keep a soft fixed elbow bend and feel a wide stretch across the pecs.',
      'Sweep hands down and together as if hugging a wide barrel — hold 1s.',
      'Control the cables smoothly back open without bending elbows further.',
    ],
    highlights: ['chest'],
    motionPath: 'M 94 88 Q 108 118 138 128 M 266 88 Q 252 118 222 128',
    timing: [1.1, 1.0, 2.2, 0.5],
  },

  'machine-chest-press': {
    view: 'side',
    scene: 'machine-chest',
    prop: 'cable-handle',
    poses: [
      {
        head: { x: 136, y: 74 },
        shoulder: { x: 134, y: 98 },
        hip: { x: 140, y: 156 },
        elbow: { x: 122, y: 116 },
        wrist: { x: 158, y: 108 },
        knee: { x: 190, y: 156 },
        ankle: { x: 196, y: 204 },
        prop: { x: 158, y: 108 },
      },
      {
        head: { x: 136, y: 74 },
        shoulder: { x: 134, y: 98 },
        hip: { x: 140, y: 156 },
        elbow: { x: 172, y: 104 },
        wrist: { x: 212, y: 104 },
        knee: { x: 190, y: 156 },
        ankle: { x: 196, y: 204 },
        prop: { x: 212, y: 104 },
      },
      {
        head: { x: 136, y: 74 },
        shoulder: { x: 134, y: 98 },
        hip: { x: 140, y: 156 },
        elbow: { x: 122, y: 116 },
        wrist: { x: 158, y: 108 },
        knee: { x: 190, y: 156 },
        ankle: { x: 196, y: 204 },
        prop: { x: 158, y: 108 },
      },
    ],
    phaseLabels: ['Full Stretch', 'Drive Forward', 'Lower Slow'],
    phaseCues: [
      'Align handles across mid-chest with back firmly locked against the pad.',
      'Push smoothly forward without letting shoulders round off the backrest.',
      'Return steadily back into the deep pec stretch before repeating.',
    ],
    highlights: ['chest', 'triceps', 'shoulder'],
    motionPath: 'M 158 108 L 212 104',
    timing: [1.0, 0.4, 2.2, 0.8],
  },

  'weighted-dips': {
    view: 'side',
    scene: 'dip-bars',
    prop: 'weight-belt',
    poses: [
      {
        head: { x: 192, y: 52 },
        shoulder: { x: 184, y: 74 },
        hip: { x: 168, y: 128 },
        elbow: { x: 176, y: 98 },
        wrist: { x: 178, y: 122 },
        knee: { x: 164, y: 168 },
        ankle: { x: 148, y: 190 },
        prop: { x: 164, y: 156 },
      },
      {
        head: { x: 204, y: 80 },
        shoulder: { x: 192, y: 102 },
        hip: { x: 162, y: 152 },
        elbow: { x: 152, y: 104 },
        wrist: { x: 178, y: 122 },
        knee: { x: 156, y: 182 },
        ankle: { x: 140, y: 198 },
        prop: { x: 158, y: 178 },
      },
      {
        head: { x: 192, y: 52 },
        shoulder: { x: 184, y: 74 },
        hip: { x: 168, y: 128 },
        elbow: { x: 176, y: 98 },
        wrist: { x: 178, y: 122 },
        knee: { x: 164, y: 168 },
        ankle: { x: 148, y: 190 },
        prop: { x: 164, y: 156 },
      },
    ],
    phaseLabels: ['Support Top', 'Lean & Lower', 'Press Up'],
    phaseCues: [
      'Hold tall with slight ~20° forward torso lean to bias chest over triceps.',
      'Descend slowly until shoulders drop just below elbows — stay controlled.',
      'Drive upward maintaining forward lean; stop slightly short of harsh lockout.',
    ],
    highlights: ['chest', 'triceps', 'shoulder'],
    motionPath: 'M 184 74 L 192 102',
    timing: [2.2, 0.8, 1.0, 0.4],
  },

  'pec-deck-flye': {
    view: 'front',
    scene: 'machine-pecdeck',
    prop: 'none',
    poses: [
      mirrorFront(64, 96, 76, 72, 92, 146),
      mirrorFront(24, 96, 12, 74, 92, 146),
      mirrorFront(64, 96, 76, 72, 92, 146),
    ],
    phaseLabels: ['Open Stretch', 'Inner Squeeze', 'Control Back'],
    phaseCues: [
      'Keep seat set so elbows rest slightly below shoulder line in deep stretch.',
      'Drive the inside of your elbows together — pause and squeeze for 1s.',
      'Resist the stack smoothly back open without letting plates slam.',
    ],
    highlights: ['chest'],
    motionPath: 'M 104 72 Q 136 60 168 74 M 256 72 Q 224 60 192 74',
    timing: [1.1, 1.0, 2.2, 0.6],
  },

  'smith-incline-press': {
    view: 'side',
    scene: 'smith-incline',
    prop: 'barbell',
    poses: [
      benchInclinePose({ x: 162, y: 90 }, { x: 164, y: 58 }),
      benchInclinePose({ x: 150, y: 140 }, { x: 162, y: 112 }),
      benchInclinePose({ x: 162, y: 90 }, { x: 164, y: 58 }),
    ],
    phaseLabels: ['Top Lockout', 'Touch Upper Chest', 'Drive Track'],
    phaseCues: [
      'Align bench so guided bar path descends smoothly just under collarbones.',
      'Lower slow for 3s to light chest touch with elbows neatly angled under bar.',
      'Drive hard upward along the fixed rails pouring force straight into pecs.',
    ],
    highlights: ['chest', 'shoulder', 'triceps'],
    motionPath: 'M 164 58 L 162 112',
    angleHint: { text: '30°', x: 116, y: 152 },
    timing: [2.4, 0.9, 1.0, 0.4],
  },

  // ====================== BACK ======================
  'weighted-pull-up': {
    view: 'front',
    scene: 'pullup-bar',
    prop: 'weight-belt',
    poses: [
      mirrorFront(36, 62, 42, 34, 88, 142, { prop: { x: 180, y: 164 } }),
      mirrorFront(56, 76, 42, 34, 52, 108, {
        head: { x: 180, y: 30 },
        knee: { x: 166, y: 146 },
        ankle: { x: 162, y: 180 },
        kneeR: { x: 194, y: 146 },
        ankleR: { x: 198, y: 180 },
        prop: { x: 180, y: 130 },
      }),
      mirrorFront(36, 62, 42, 34, 88, 142, { prop: { x: 180, y: 164 } }),
    ],
    phaseLabels: ['Dead Hang', 'Chest to Bar', 'Lower Slow'],
    phaseCues: [
      'Start from a full overhead stretch with shoulder blades relaxed upward.',
      'Depress blades first, then drive elbows sharply toward your hip pockets.',
      'Control 3s all the way back to a full dead hang without swinging legs.',
    ],
    highlights: ['back', 'biceps', 'forearm'],
    motionPath: 'M 180 88 L 180 52',
    timing: [1.1, 0.8, 2.4, 0.5],
  },

  'lat-pulldown': {
    view: 'front',
    scene: 'lat-pulldown-front',
    prop: 'lat-bar',
    cableAnchor: { x: 180, y: 20 },
    poses: [
      mirrorFront(42, 66, 52, 42, 102, 152, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
        prop: { x: 180, y: 42 },
      }),
      mirrorFront(58, 128, 52, 92, 102, 152, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
        prop: { x: 180, y: 92 },
      }),
      mirrorFront(42, 66, 52, 42, 102, 152, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
        prop: { x: 180, y: 42 },
      }),
    ],
    phaseLabels: ['Full Stretch', 'Pull to Chest', 'Return Tall'],
    phaseCues: [
      'Lock thighs snug beneath the pad and let lats lengthen fully overhead.',
      'Drive elbows straight down alongside ribs until bar meets upper chest.',
      'Control bar smoothly back up for 3 seconds keeping torso lean ~15°.',
    ],
    highlights: ['back', 'biceps'],
    motionPath: 'M 180 42 L 180 92',
    timing: [1.0, 0.8, 2.3, 0.5],
  },

  'barbell-row': {
    view: 'side',
    scene: 'floor',
    prop: 'barbell',
    poses: [
      {
        head: { x: 214, y: 80 },
        shoulder: { x: 196, y: 96 },
        hip: { x: 146, y: 120 },
        elbow: { x: 196, y: 132 },
        wrist: { x: 198, y: 168 },
        knee: { x: 166, y: 162 },
        ankle: { x: 158, y: 204 },
        prop: { x: 198, y: 168 },
      },
      {
        head: { x: 214, y: 80 },
        shoulder: { x: 196, y: 96 },
        hip: { x: 146, y: 120 },
        elbow: { x: 162, y: 86 },
        wrist: { x: 174, y: 120 },
        knee: { x: 166, y: 162 },
        ankle: { x: 158, y: 204 },
        prop: { x: 174, y: 120 },
      },
      {
        head: { x: 214, y: 80 },
        shoulder: { x: 196, y: 96 },
        hip: { x: 146, y: 120 },
        elbow: { x: 196, y: 132 },
        wrist: { x: 198, y: 168 },
        knee: { x: 166, y: 162 },
        ankle: { x: 158, y: 204 },
        prop: { x: 198, y: 168 },
      },
    ],
    phaseLabels: ['Hinge Hang', 'Row to Ribs', 'Lower Control'],
    phaseCues: [
      'Hold a rock-solid 40° hip hinge with braced abs and flat neutral back.',
      'Pull bar sharply into lower ribs/navel driving elbows up past torso.',
      'Lower back to full lat hang without bouncing your hips upright.',
    ],
    highlights: ['back', 'biceps', 'hamstring'],
    motionPath: 'M 198 168 L 174 120',
    angleHint: { text: '40°', x: 124, y: 112 },
    timing: [0.9, 0.7, 2.0, 0.4],
  },

  'chest-supported-row': {
    view: 'side',
    scene: 'machine-row',
    prop: 'cable-handle',
    poses: [
      {
        head: { x: 200, y: 74 },
        shoulder: { x: 186, y: 98 },
        hip: { x: 148, y: 148 },
        elbow: { x: 214, y: 114 },
        wrist: { x: 244, y: 118 },
        knee: { x: 190, y: 164 },
        ankle: { x: 196, y: 204 },
        prop: { x: 244, y: 118 },
      },
      {
        head: { x: 200, y: 74 },
        shoulder: { x: 186, y: 98 },
        hip: { x: 148, y: 148 },
        elbow: { x: 154, y: 102 },
        wrist: { x: 186, y: 118 },
        knee: { x: 190, y: 164 },
        ankle: { x: 196, y: 204 },
        prop: { x: 186, y: 118 },
      },
      {
        head: { x: 200, y: 74 },
        shoulder: { x: 186, y: 98 },
        hip: { x: 148, y: 148 },
        elbow: { x: 214, y: 114 },
        wrist: { x: 244, y: 118 },
        knee: { x: 190, y: 164 },
        ankle: { x: 196, y: 204 },
        prop: { x: 244, y: 118 },
      },
    ],
    phaseLabels: ['Protract Stretch', 'Squeeze Back', 'Return Slow'],
    phaseCues: [
      'Glue sternum firmly into pad and let shoulder blades reach forward.',
      'Drive elbows back hard and pinch blades together for 1 full second.',
      'Zero momentum — lower smoothly back into full upper-back stretch.',
    ],
    highlights: ['back', 'biceps'],
    motionPath: 'M 244 118 L 186 118',
    timing: [1.0, 0.9, 2.2, 0.5],
  },

  'seated-cable-row': {
    view: 'side',
    scene: 'seated-row',
    prop: 'cable-handle',
    cableAnchor: { x: 292, y: 138 },
    poses: [
      {
        head: { x: 146, y: 78 },
        shoulder: { x: 140, y: 102 },
        hip: { x: 128, y: 158 },
        elbow: { x: 174, y: 120 },
        wrist: { x: 208, y: 134 },
        knee: { x: 192, y: 152 },
        ankle: { x: 254, y: 168 },
        prop: { x: 208, y: 134 },
      },
      {
        head: { x: 132, y: 76 },
        shoulder: { x: 128, y: 100 },
        hip: { x: 128, y: 158 },
        elbow: { x: 106, y: 124 },
        wrist: { x: 144, y: 138 },
        knee: { x: 192, y: 152 },
        ankle: { x: 254, y: 168 },
        prop: { x: 144, y: 138 },
      },
      {
        head: { x: 146, y: 78 },
        shoulder: { x: 140, y: 102 },
        hip: { x: 128, y: 158 },
        elbow: { x: 174, y: 120 },
        wrist: { x: 208, y: 134 },
        knee: { x: 192, y: 152 },
        ankle: { x: 254, y: 168 },
        prop: { x: 208, y: 134 },
      },
    ],
    phaseLabels: ['Forward Reach', 'Pull to Belly', 'Control Out'],
    phaseCues: [
      'Sit tall with tiny forward reach — keep chest proud and knees soft.',
      'Brush elbows cleanly past ribs pulling handle straight into lower stomach.',
      'Resist cable pull back to full stretch without rocking lower back.',
    ],
    highlights: ['back', 'biceps'],
    motionPath: 'M 208 134 L 144 138',
    timing: [1.0, 0.8, 2.2, 0.4],
  },

  'single-arm-db-row': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'dumbbell',
    poses: [
      {
        head: { x: 214, y: 98 },
        shoulder: { x: 190, y: 108 },
        hip: { x: 132, y: 118 },
        elbow: { x: 194, y: 144 },
        wrist: { x: 196, y: 178 },
        knee: { x: 138, y: 164 },
        ankle: { x: 124, y: 204 },
        prop: { x: 196, y: 178 },
      },
      {
        head: { x: 214, y: 98 },
        shoulder: { x: 190, y: 108 },
        hip: { x: 132, y: 118 },
        elbow: { x: 148, y: 90 },
        wrist: { x: 158, y: 122 },
        knee: { x: 138, y: 164 },
        ankle: { x: 124, y: 204 },
        prop: { x: 158, y: 122 },
      },
      {
        head: { x: 214, y: 98 },
        shoulder: { x: 190, y: 108 },
        hip: { x: 132, y: 118 },
        elbow: { x: 194, y: 144 },
        wrist: { x: 196, y: 178 },
        knee: { x: 138, y: 164 },
        ankle: { x: 124, y: 204 },
        prop: { x: 196, y: 178 },
      },
    ],
    phaseLabels: ['Bottom Stretch', 'Arc to Hip', 'Lower Slow'],
    phaseCues: [
      'Brace non-working hand firmly on bench and let lat stretch gently downward.',
      'Sweep dumbbell backward in a curved arc right toward your hip pocket.',
      'Resist twisting torso — lower cleanly back to straight hanging arm.',
    ],
    highlights: ['back', 'biceps'],
    motionPath: 'M 196 178 Q 186 144 158 122',
    timing: [1.0, 0.7, 2.1, 0.5],
  },

  'straight-arm-pulldown': {
    view: 'side',
    scene: 'cable-high-side',
    prop: 'cable-rope',
    cableAnchor: { x: 282, y: 38 },
    poses: [
      {
        head: { x: 150, y: 74 },
        shoulder: { x: 140, y: 94 },
        hip: { x: 122, y: 138 },
        elbow: { x: 174, y: 82 },
        wrist: { x: 208, y: 68 },
        knee: { x: 134, y: 172 },
        ankle: { x: 128, y: 204 },
        prop: { x: 208, y: 68 },
      },
      {
        head: { x: 150, y: 74 },
        shoulder: { x: 140, y: 94 },
        hip: { x: 122, y: 138 },
        elbow: { x: 144, y: 126 },
        wrist: { x: 150, y: 158 },
        knee: { x: 134, y: 172 },
        ankle: { x: 128, y: 204 },
        prop: { x: 150, y: 158 },
      },
      {
        head: { x: 150, y: 74 },
        shoulder: { x: 140, y: 94 },
        hip: { x: 122, y: 138 },
        elbow: { x: 174, y: 82 },
        wrist: { x: 208, y: 68 },
        knee: { x: 134, y: 172 },
        ankle: { x: 128, y: 204 },
        prop: { x: 208, y: 68 },
      },
    ],
    phaseLabels: ['Overhead Reach', 'Sweep to Thighs', 'Control Up'],
    phaseCues: [
      'Slight hip hinge, keep elbows softly fixed — feel the long lat stretch.',
      'Sweep straight arms smoothly down to thighs and squeeze lats for 1s.',
      'Let rope glide back overhead without bending elbows into a pushdown.',
    ],
    highlights: ['back', 'abs'],
    motionPath: 'M 208 68 Q 204 128 150 158',
    timing: [1.1, 0.9, 2.2, 0.4],
  },

  'barbell-shrug': {
    view: 'front',
    scene: 'floor',
    prop: 'barbell',
    poses: [
      mirrorFront(30, 122, 32, 152, 86, 138, { prop: { x: 180, y: 152 } }),
      mirrorFront(32, 108, 32, 138, 71, 138, {
        head: { x: 180, y: 60 },
        prop: { x: 180, y: 138 },
      }),
      mirrorFront(30, 122, 32, 152, 86, 138, { prop: { x: 180, y: 152 } }),
    ],
    phaseLabels: ['Dead Hang', 'Elevate & Hold', 'Lower Slow'],
    phaseCues: [
      'Let barbell pull shoulders straight downward into a full upper-trap stretch.',
      'Shrug linearly straight up toward your ears — hold peak squeeze 1–2s.',
      'Never roll shoulders in circles; lower strictly vertical under control.',
    ],
    highlights: ['back', 'shoulder', 'forearm'],
    motionPath: 'M 156 86 L 156 71 M 204 86 L 204 71',
    timing: [0.8, 1.4, 1.8, 0.6],
  },

  hyperextension: {
    view: 'side',
    scene: 'hyper-bench',
    prop: 'none',
    poses: [
      {
        head: { x: 222, y: 66 },
        shoulder: { x: 204, y: 80 },
        hip: { x: 162, y: 120 },
        elbow: { x: 206, y: 98 },
        wrist: { x: 214, y: 80 },
        knee: { x: 134, y: 162 },
        ankle: { x: 108, y: 196 },
      },
      {
        head: { x: 222, y: 164 },
        shoulder: { x: 208, y: 146 },
        hip: { x: 162, y: 120 },
        elbow: { x: 202, y: 168 },
        wrist: { x: 218, y: 160 },
        knee: { x: 134, y: 162 },
        ankle: { x: 108, y: 196 },
      },
      {
        head: { x: 222, y: 66 },
        shoulder: { x: 204, y: 80 },
        hip: { x: 162, y: 120 },
        elbow: { x: 206, y: 98 },
        wrist: { x: 214, y: 80 },
        knee: { x: 134, y: 162 },
        ankle: { x: 108, y: 196 },
      },
    ],
    phaseLabels: ['Neutral Top', 'Controlled Hinge', 'Squeeze Glutes'],
    phaseCues: [
      'Align pad just below hip bones; finish in a clean straight torso line.',
      'Hinge down smoothly feeling hamstrings and glutes load up.',
      'Drive hips into the pad to rise — avoid over-arching the lower back.',
    ],
    highlights: ['glute', 'hamstring', 'back'],
    motionPath: 'M 204 80 Q 230 112 208 146',
    timing: [2.2, 0.7, 1.0, 0.8],
  },

  // ====================== SHOULDERS ======================
  'overhead-barbell-press': {
    view: 'side',
    scene: 'floor',
    prop: 'barbell',
    poses: [
      {
        head: { x: 180, y: 62 },
        shoulder: { x: 178, y: 84 },
        hip: { x: 178, y: 136 },
        elbow: { x: 192, y: 106 },
        wrist: { x: 186, y: 80 },
        knee: { x: 180, y: 172 },
        ankle: { x: 178, y: 204 },
        prop: { x: 186, y: 80 },
      },
      {
        head: { x: 182, y: 62 },
        shoulder: { x: 178, y: 84 },
        hip: { x: 178, y: 136 },
        elbow: { x: 182, y: 58 },
        wrist: { x: 178, y: 30 },
        knee: { x: 180, y: 172 },
        ankle: { x: 178, y: 204 },
        prop: { x: 178, y: 30 },
      },
      {
        head: { x: 180, y: 62 },
        shoulder: { x: 178, y: 84 },
        hip: { x: 178, y: 136 },
        elbow: { x: 192, y: 106 },
        wrist: { x: 186, y: 80 },
        knee: { x: 180, y: 172 },
        ankle: { x: 178, y: 204 },
        prop: { x: 186, y: 80 },
      },
    ],
    phaseLabels: ['Rack Position', 'Lock Overhead', 'Lower Controlled'],
    phaseCues: [
      'Brace glutes and abs hard; bar rests across front delts with vertical forearms.',
      'Press straight up and subtly push your head through under the bar at lockout.',
      'Return smoothly back to collarbone keeping ribs stacked over hips.',
    ],
    highlights: ['shoulder', 'triceps'],
    motionPath: 'M 186 80 L 178 30',
    timing: [1.0, 0.5, 2.0, 0.6],
  },

  'seated-db-shoulder-press': {
    view: 'front',
    scene: 'bench-vertical',
    prop: 'dumbbell-pair',
    poses: [
      mirrorFront(54, 100, 56, 70, 96, 150, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
      }),
      mirrorFront(42, 64, 34, 34, 96, 150, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
      }),
      mirrorFront(54, 100, 56, 70, 96, 150, {
        knee: { x: 158, y: 162 },
        ankle: { x: 158, y: 204 },
        kneeR: { x: 202, y: 162 },
        ankleR: { x: 202, y: 204 },
      }),
    ],
    phaseLabels: ['Ear Level', 'Press Overhead', 'Lower Slow'],
    phaseCues: [
      'Angle elbows ~30° forward (scapular plane) with wrists stacked cleanly.',
      'Drive dumbbells up smoothly without arching away from the backrest.',
      'Take 3 controlled seconds lowering to jaw/ear height every rep.',
    ],
    highlights: ['shoulder', 'triceps'],
    motionPath: 'M 124 70 L 146 34 M 236 70 L 214 34',
    timing: [1.0, 0.5, 2.2, 0.6],
  },

  'cable-lateral-raise': {
    view: 'front',
    scene: 'cable-side-front',
    prop: 'cable-handle',
    cableAnchor: { x: 76, y: 170 },
    poses: [
      frontStanding(
        { x: 150, y: 112 },
        { x: 146, y: 140 },
        { x: 204, y: 114 },
        { x: 186, y: 140 }
      ),
      frontStanding(
        { x: 150, y: 112 },
        { x: 146, y: 140 },
        { x: 234, y: 84 },
        { x: 266, y: 82 }
      ),
      frontStanding(
        { x: 150, y: 112 },
        { x: 146, y: 140 },
        { x: 204, y: 114 },
        { x: 186, y: 140 }
      ),
    ],
    phaseLabels: ['Bottom Tension', 'Sweep Wide', 'Control Down'],
    phaseCues: [
      'Start with cable pulling across thighs — constant stretch tension right away.',
      'Sweep arm outward keeping shoulders relaxed down (lead with elbow).',
      'Pause briefly at shoulder height, then resist the pull back to bottom.',
    ],
    highlights: ['shoulder'],
    motionPath: 'M 186 140 Q 252 132 266 82',
    timing: [0.9, 0.7, 2.0, 0.4],
  },

  'dumbbell-lateral-raise': {
    view: 'front',
    scene: 'floor',
    prop: 'dumbbell-pair',
    poses: [
      mirrorFront(28, 118, 30, 148),
      mirrorFront(54, 84, 86, 82),
      mirrorFront(28, 118, 30, 148),
    ],
    phaseLabels: ['Start Sides', 'Raise to T', 'Lower Slow'],
    phaseCues: [
      'Slight ~10° forward lean with dumbbells resting outside thighs.',
      'Reach OUT toward the side walls — avoid shrugging traps upward.',
      'Lower steadily over 2 seconds keeping pinkies level with thumbs.',
    ],
    highlights: ['shoulder'],
    motionPath: 'M 150 148 Q 108 128 94 82 M 210 148 Q 252 128 266 82',
    timing: [0.9, 0.7, 2.0, 0.4],
  },

  'face-pull': {
    view: 'side',
    scene: 'cable-mid-side',
    prop: 'cable-rope',
    cableAnchor: { x: 292, y: 74 },
    poses: [
      {
        head: { x: 138, y: 66 },
        shoulder: { x: 134, y: 88 },
        hip: { x: 132, y: 140 },
        elbow: { x: 172, y: 86 },
        wrist: { x: 208, y: 80 },
        knee: { x: 142, y: 174 },
        ankle: { x: 134, y: 204 },
        prop: { x: 208, y: 80 },
      },
      {
        head: { x: 138, y: 66 },
        shoulder: { x: 134, y: 88 },
        hip: { x: 132, y: 140 },
        elbow: { x: 112, y: 76 },
        wrist: { x: 126, y: 58 },
        knee: { x: 142, y: 174 },
        ankle: { x: 134, y: 204 },
        prop: { x: 126, y: 58 },
      },
      {
        head: { x: 138, y: 66 },
        shoulder: { x: 134, y: 88 },
        hip: { x: 132, y: 140 },
        elbow: { x: 172, y: 86 },
        wrist: { x: 208, y: 80 },
        knee: { x: 142, y: 174 },
        ankle: { x: 134, y: 204 },
        prop: { x: 208, y: 80 },
      },
    ],
    phaseLabels: ['Arms Extended', 'Pull & Rotate', 'Return Slow'],
    phaseCues: [
      'Hold rope at eye height with thumbs pointed back and core braced.',
      'Pull handles beside your temples while rotating thumbs backward — hold 1s.',
      'Extend slowly without letting the cable yank your torso forward.',
    ],
    highlights: ['shoulder', 'back'],
    motionPath: 'M 208 80 L 126 58',
    timing: [0.9, 0.9, 2.0, 0.4],
  },

  'reverse-pec-deck': {
    view: 'back',
    rearView: true,
    scene: 'machine-pecdeck',
    prop: 'none',
    poses: [
      mirrorFront(22, 92, 16, 78, 92, 146),
      mirrorFront(58, 92, 82, 88, 92, 146),
      mirrorFront(22, 92, 16, 78, 92, 146),
    ],
    phaseLabels: ['Hands Forward', 'Sweep Wide', 'Control In'],
    phaseCues: [
      'Sit facing chest pad with soft elbow bend and shoulders relaxed down.',
      'Push backs of hands wide outward squeezing strictly the rear delts.',
      'Return smoothly keeping continuous tension across the back of shoulders.',
    ],
    highlights: ['shoulder', 'back'],
    motionPath: 'M 164 78 Q 130 74 98 88 M 196 78 Q 230 74 262 88',
    timing: [1.0, 0.9, 2.2, 0.5],
  },

  // ====================== BICEPS ======================
  'incline-db-curl': {
    view: 'side',
    scene: 'bench-incline',
    prop: 'dumbbell',
    poses: [
      benchInclinePose({ x: 140, y: 152 }, { x: 138, y: 184 }),
      benchInclinePose({ x: 144, y: 152 }, { x: 168, y: 126 }),
      benchInclinePose({ x: 140, y: 152 }, { x: 138, y: 184 }),
    ],
    phaseLabels: ['Long Stretch', 'Peak Supinate', 'Lower 3s'],
    phaseCues: [
      'Let arms hang straight behind torso — keep upper arms pinned downward.',
      'Curl smoothly upward rotating pinky slightly toward your outer shoulder.',
      'Resist swinging the elbow forward; take 3 full seconds back to dead hang.',
    ],
    highlights: ['biceps', 'forearm'],
    motionPath: 'M 138 184 Q 170 166 168 126',
    angleHint: { text: '50°', x: 118, y: 152 },
    timing: [1.0, 0.7, 2.4, 0.6],
  },

  'ez-bar-curl': {
    view: 'side',
    scene: 'floor',
    prop: 'ez-bar',
    poses: [
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 174, y: 118 },
        wrist: { x: 178, y: 152 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 178, y: 152 },
      },
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 182, y: 116 },
        wrist: { x: 196, y: 84 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 196, y: 84 },
      },
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 174, y: 118 },
        wrist: { x: 178, y: 152 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 178, y: 152 },
      },
    ],
    phaseLabels: ['Full Extension', 'Curl & Squeeze', 'Lower Slow'],
    phaseCues: [
      'Pin upper arms firmly by your ribcage with knees soft and core tight.',
      'Drive cambered EZ bar cleanly upward to full flexion with zero back lean.',
      'Lower slow over 3 seconds all the way back to full biceps extension.',
    ],
    highlights: ['biceps', 'forearm'],
    motionPath: 'M 178 152 Q 214 126 196 84',
    timing: [1.0, 0.7, 2.2, 0.4],
  },

  'hammer-curl': {
    view: 'side',
    scene: 'floor',
    prop: 'dumbbell',
    poses: [
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 174, y: 118 },
        wrist: { x: 178, y: 152 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 178, y: 152 },
      },
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 180, y: 116 },
        wrist: { x: 194, y: 84 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 194, y: 84 },
      },
      {
        head: { x: 176, y: 60 },
        shoulder: { x: 172, y: 82 },
        hip: { x: 172, y: 136 },
        elbow: { x: 174, y: 118 },
        wrist: { x: 178, y: 152 },
        knee: { x: 174, y: 172 },
        ankle: { x: 172, y: 204 },
        prop: { x: 178, y: 152 },
      },
    ],
    phaseLabels: ['Neutral Hang', 'Thumb-Up Curl', 'Lower Control'],
    phaseCues: [
      'Hold palms strictly facing inward (neutral grip) to hammer brachialis.',
      'Curl thumbs straight toward front delts without swinging torso.',
      'Control full descent back down before starting next clean rep.',
    ],
    highlights: ['biceps', 'forearm'],
    motionPath: 'M 178 152 Q 212 126 194 84',
    timing: [0.9, 0.7, 2.0, 0.4],
  },

  'bayesian-cable-curl': {
    view: 'side',
    scene: 'cable-low-side',
    prop: 'cable-handle',
    cableAnchor: { x: 74, y: 168 },
    poses: [
      {
        head: { x: 188, y: 60 },
        shoulder: { x: 182, y: 82 },
        hip: { x: 178, y: 136 },
        elbow: { x: 160, y: 114 },
        wrist: { x: 142, y: 144 },
        knee: { x: 194, y: 172 },
        ankle: { x: 204, y: 204 },
        prop: { x: 142, y: 144 },
      },
      {
        head: { x: 188, y: 60 },
        shoulder: { x: 182, y: 82 },
        hip: { x: 178, y: 136 },
        elbow: { x: 170, y: 116 },
        wrist: { x: 192, y: 88 },
        knee: { x: 194, y: 172 },
        ankle: { x: 204, y: 204 },
        prop: { x: 192, y: 88 },
      },
      {
        head: { x: 188, y: 60 },
        shoulder: { x: 182, y: 82 },
        hip: { x: 178, y: 136 },
        elbow: { x: 160, y: 114 },
        wrist: { x: 142, y: 144 },
        knee: { x: 194, y: 172 },
        ankle: { x: 204, y: 204 },
        prop: { x: 142, y: 144 },
      },
    ],
    phaseLabels: ['Stretched Back', 'Curl Forward', 'Slow Negative'],
    phaseCues: [
      'Step away from low pulley keeping working elbow behind your ribcage.',
      'Flex smoothly forward keeping shoulder steady — huge constant tension.',
      'Control 3s all the way back into deep lengthened long-head stretch.',
    ],
    highlights: ['biceps', 'forearm'],
    motionPath: 'M 142 144 Q 186 138 192 88',
    timing: [1.0, 0.8, 2.3, 0.5],
  },

  // ====================== TRICEPS ======================
  'overhead-cable-tricep-ext': {
    view: 'side',
    scene: 'cable-overhead-side',
    prop: 'cable-rope',
    cableAnchor: { x: 74, y: 108 },
    poses: [
      {
        head: { x: 194, y: 64 },
        shoulder: { x: 184, y: 86 },
        hip: { x: 172, y: 138 },
        elbow: { x: 202, y: 54 },
        wrist: { x: 168, y: 56 },
        knee: { x: 188, y: 174 },
        ankle: { x: 196, y: 204 },
        prop: { x: 168, y: 56 },
      },
      {
        head: { x: 194, y: 64 },
        shoulder: { x: 184, y: 86 },
        hip: { x: 172, y: 138 },
        elbow: { x: 206, y: 58 },
        wrist: { x: 240, y: 42 },
        knee: { x: 188, y: 174 },
        ankle: { x: 196, y: 204 },
        prop: { x: 240, y: 42 },
      },
      {
        head: { x: 194, y: 64 },
        shoulder: { x: 184, y: 86 },
        hip: { x: 172, y: 138 },
        elbow: { x: 202, y: 54 },
        wrist: { x: 168, y: 56 },
        knee: { x: 188, y: 174 },
        ankle: { x: 196, y: 204 },
        prop: { x: 168, y: 56 },
      },
    ],
    phaseLabels: ['Deep Stretch', 'Extend Out', 'Return Slow'],
    phaseCues: [
      'Lock upper arms beside ears angled slightly forward in deep stretch.',
      'Extend forearms forward and split rope smoothly into full lockout.',
      'Control cable back behind your head without flaring elbows outward.',
    ],
    highlights: ['triceps'],
    motionPath: 'M 168 56 Q 204 28 240 42',
    timing: [1.0, 0.7, 2.2, 0.5],
  },

  'cable-tricep-pushdown': {
    view: 'side',
    scene: 'cable-high-side',
    prop: 'cable-rope',
    cableAnchor: { x: 274, y: 38 },
    poses: [
      {
        head: { x: 168, y: 60 },
        shoulder: { x: 164, y: 82 },
        hip: { x: 158, y: 136 },
        elbow: { x: 168, y: 118 },
        wrist: { x: 198, y: 102 },
        knee: { x: 166, y: 172 },
        ankle: { x: 160, y: 204 },
        prop: { x: 198, y: 102 },
      },
      {
        head: { x: 168, y: 60 },
        shoulder: { x: 164, y: 82 },
        hip: { x: 158, y: 136 },
        elbow: { x: 172, y: 118 },
        wrist: { x: 186, y: 152 },
        knee: { x: 166, y: 172 },
        ankle: { x: 160, y: 204 },
        prop: { x: 186, y: 152 },
      },
      {
        head: { x: 168, y: 60 },
        shoulder: { x: 164, y: 82 },
        hip: { x: 158, y: 136 },
        elbow: { x: 168, y: 118 },
        wrist: { x: 198, y: 102 },
        knee: { x: 166, y: 172 },
        ankle: { x: 160, y: 204 },
        prop: { x: 198, y: 102 },
      },
    ],
    phaseLabels: ['Elbows Pinned', 'Full Lockout', 'Control Up'],
    phaseCues: [
      'Pin upper arms tight to ribs — only hinge cleanly at the elbow joint.',
      'Press attachment down to full straight-arm squeeze and hold briefly.',
      'Let rope glide up past horizontal without leaning over it with chest.',
    ],
    highlights: ['triceps'],
    motionPath: 'M 198 102 Q 212 130 186 152',
    timing: [0.9, 0.7, 2.0, 0.4],
  },

  'skull-crusher': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'ez-bar',
    poses: [
      benchFlatPose({ x: 122, y: 108 }, { x: 112, y: 74 }),
      benchFlatPose({ x: 118, y: 108 }, { x: 88, y: 124 }),
      benchFlatPose({ x: 122, y: 108 }, { x: 112, y: 74 }),
    ],
    phaseLabels: ['Angled Top', 'Behind Head', 'Extend Up'],
    phaseCues: [
      'Angle upper arms ~15° backward past vertical for constant long-head load.',
      'Bend strictly at elbows lowering bar behind top of your head (not nose!).',
      'Extend powerfully back to the angled top position without swinging shoulders.',
    ],
    highlights: ['triceps'],
    motionPath: 'M 112 74 Q 82 90 88 124',
    timing: [2.2, 0.8, 1.0, 0.4],
  },

  'close-grip-bench': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'barbell-small',
    poses: [
      benchFlatPose({ x: 146, y: 108 }, { x: 144, y: 74 }, true),
      benchFlatPose({ x: 162, y: 152 }, { x: 156, y: 122 }, true),
      benchFlatPose({ x: 146, y: 108 }, { x: 144, y: 74 }, true),
    ],
    phaseLabels: ['Shoulder Grip', 'Tuck Down', 'Lock Triceps'],
    phaseCues: [
      'Grip around shoulder width (not touching) to keep wrists stacked and pain-free.',
      'Track elbows tightly alongside your torso down to lower sternum.',
      'Drive sharply straight up into strong triceps lockout.',
    ],
    highlights: ['triceps', 'chest'],
    motionPath: 'M 144 74 L 156 122',
    timing: [2.2, 0.7, 1.0, 0.5],
  },

  // ====================== FOREARMS ======================
  'wrist-curl': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'dumbbell',
    poses: [
      {
        head: { x: 126, y: 74 },
        shoulder: { x: 124, y: 98 },
        hip: { x: 118, y: 148 },
        elbow: { x: 160, y: 138 },
        wrist: { x: 204, y: 142 },
        knee: { x: 170, y: 158 },
        ankle: { x: 178, y: 204 },
        prop: { x: 214, y: 152 },
      },
      {
        head: { x: 126, y: 74 },
        shoulder: { x: 124, y: 98 },
        hip: { x: 118, y: 148 },
        elbow: { x: 160, y: 138 },
        wrist: { x: 204, y: 142 },
        knee: { x: 170, y: 158 },
        ankle: { x: 178, y: 204 },
        prop: { x: 212, y: 128 },
      },
      {
        head: { x: 126, y: 74 },
        shoulder: { x: 124, y: 98 },
        hip: { x: 118, y: 148 },
        elbow: { x: 160, y: 138 },
        wrist: { x: 204, y: 142 },
        knee: { x: 170, y: 158 },
        ankle: { x: 178, y: 204 },
        prop: { x: 214, y: 152 },
      },
    ],
    phaseLabels: ['Roll Down', 'Curl Wrist', 'Hold & Lower'],
    phaseCues: [
      'Anchor forearm flat across bench pad letting wrist hang cleanly past edge.',
      'Flex wrist upward firmly squeezing forearm flexors for 1 full second.',
      'Roll weight slowly down toward fingertips for complete range of motion.',
    ],
    highlights: ['forearm'],
    motionPath: 'M 214 152 L 212 128',
    timing: [0.9, 0.9, 1.8, 0.4],
  },

  // ====================== LEGS: QUADS ======================
  'barbell-back-squat': {
    view: 'side',
    scene: 'rack-squat',
    prop: 'barbell',
    poses: [
      squatPose(
        { x: 176, y: 124 },
        { x: 178, y: 72 },
        { x: 184, y: 164 },
        { x: 166, y: 94 },
        { x: 174, y: 72 }
      ),
      squatPose(
        { x: 146, y: 168 },
        { x: 182, y: 116 },
        { x: 206, y: 160 },
        { x: 170, y: 136 },
        { x: 178, y: 114 }
      ),
      squatPose(
        { x: 176, y: 124 },
        { x: 178, y: 72 },
        { x: 184, y: 164 },
        { x: 166, y: 94 },
        { x: 174, y: 72 }
      ),
    ],
    phaseLabels: ['Stand Tall', 'Below Parallel', 'Drive Up'],
    phaseCues: [
      'Bar locked tight on upper traps; inhale 360° belly brace before descending.',
      'Break smoothly at hips and knees simultaneously, heels glued flat.',
      'Push floor away driving chest and hips upward at the exact same speed.',
    ],
    highlights: ['thigh', 'glute', 'hamstring'],
    motionPath: 'M 178 70 L 182 114',
    timing: [2.5, 0.7, 1.1, 0.6],
  },

  'leg-press': {
    view: 'side',
    scene: 'machine-legpress',
    prop: 'none',
    poses: [
      {
        head: { x: 114, y: 112 },
        shoulder: { x: 122, y: 132 },
        hip: { x: 144, y: 174 },
        elbow: { x: 140, y: 158 },
        wrist: { x: 156, y: 176 },
        knee: { x: 192, y: 130 },
        ankle: { x: 238, y: 92 },
        propExtra: { x: 244, y: 84 },
      },
      {
        head: { x: 114, y: 112 },
        shoulder: { x: 122, y: 132 },
        hip: { x: 144, y: 174 },
        elbow: { x: 140, y: 158 },
        wrist: { x: 156, y: 176 },
        knee: { x: 162, y: 146 },
        ankle: { x: 204, y: 120 },
        propExtra: { x: 210, y: 112 },
      },
      {
        head: { x: 114, y: 112 },
        shoulder: { x: 122, y: 132 },
        hip: { x: 144, y: 174 },
        elbow: { x: 140, y: 158 },
        wrist: { x: 156, y: 176 },
        knee: { x: 192, y: 130 },
        ankle: { x: 238, y: 92 },
        propExtra: { x: 244, y: 84 },
      },
    ],
    phaseLabels: ['Soft Lockout', 'Deep Knee Bend', 'Drive Sled'],
    phaseCues: [
      'Pull yourself tight into the seat handles; keep knees slightly soft at top.',
      'Lower carriage deep toward chest without tailbone peeling off the pad.',
      'Drive powerfully through mid-foot & heels back up smoothly.',
    ],
    highlights: ['thigh', 'glute'],
    motionPath: 'M 244 84 L 210 112',
    timing: [2.4, 0.7, 1.0, 0.4],
  },

  'hack-squat': {
    view: 'side',
    scene: 'machine-hack',
    prop: 'none',
    poses: [
      {
        head: { x: 140, y: 54 },
        shoulder: { x: 148, y: 74 },
        hip: { x: 174, y: 124 },
        elbow: { x: 164, y: 86 },
        wrist: { x: 154, y: 74 },
        knee: { x: 194, y: 164 },
        ankle: { x: 212, y: 200 },
        propExtra: { x: 148, y: 74 },
      },
      {
        head: { x: 164, y: 96 },
        shoulder: { x: 172, y: 116 },
        hip: { x: 198, y: 166 },
        elbow: { x: 186, y: 126 },
        wrist: { x: 176, y: 114 },
        knee: { x: 232, y: 168 },
        ankle: { x: 212, y: 200 },
        propExtra: { x: 172, y: 116 },
      },
      {
        head: { x: 140, y: 54 },
        shoulder: { x: 148, y: 74 },
        hip: { x: 174, y: 124 },
        elbow: { x: 164, y: 86 },
        wrist: { x: 154, y: 74 },
        knee: { x: 194, y: 164 },
        ankle: { x: 212, y: 200 },
        propExtra: { x: 148, y: 74 },
      },
    ],
    phaseLabels: ['Top Carriage', 'Deep Pocket', 'Drive Up'],
    phaseCues: [
      'Pin upper back and hips flat against the angled pad before unlocking.',
      'Let knees travel smoothly forward over toes — pause lightly at bottom.',
      'Drive through full foot accelerating straight up without slamming knees.',
    ],
    highlights: ['thigh', 'glute'],
    motionPath: 'M 148 74 L 172 116',
    timing: [2.4, 0.8, 1.0, 0.4],
  },

  'bulgarian-split-squat': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'dumbbell',
    poses: [
      {
        head: { x: 198, y: 54 },
        shoulder: { x: 192, y: 76 },
        hip: { x: 184, y: 130 },
        elbow: { x: 192, y: 110 },
        wrist: { x: 194, y: 142 },
        knee: { x: 208, y: 164 },
        ankle: { x: 212, y: 204 },
        kneeR: { x: 156, y: 162 },
        ankleR: { x: 114, y: 144 },
        prop: { x: 194, y: 142 },
      },
      {
        head: { x: 204, y: 82 },
        shoulder: { x: 196, y: 102 },
        hip: { x: 180, y: 156 },
        elbow: { x: 194, y: 136 },
        wrist: { x: 196, y: 168 },
        knee: { x: 220, y: 164 },
        ankle: { x: 212, y: 204 },
        kneeR: { x: 150, y: 196 },
        ankleR: { x: 114, y: 144 },
        prop: { x: 196, y: 168 },
      },
      {
        head: { x: 198, y: 54 },
        shoulder: { x: 192, y: 76 },
        hip: { x: 184, y: 130 },
        elbow: { x: 192, y: 110 },
        wrist: { x: 194, y: 142 },
        knee: { x: 208, y: 164 },
        ankle: { x: 212, y: 204 },
        kneeR: { x: 156, y: 162 },
        ankleR: { x: 114, y: 144 },
        prop: { x: 194, y: 142 },
      },
    ],
    phaseLabels: ['Front Loaded', 'Sink Deep', 'Drive Front Leg'],
    phaseCues: [
      'Rest laces of rear foot lightly — keep 85%+ of your load on front foot.',
      'Sink hips down & slightly back until rear knee kisses close to floor.',
      'Push hard through front mid-foot without kicking off the back bench.',
    ],
    highlights: ['thigh', 'glute'],
    motionPath: 'M 192 76 L 196 102',
    timing: [2.3, 0.8, 1.0, 0.5],
  },

  'leg-extension': {
    view: 'side',
    scene: 'machine-legext',
    prop: 'none',
    poses: [
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 142, y: 132 },
        wrist: { x: 162, y: 160 },
        knee: { x: 192, y: 154 },
        ankle: { x: 182, y: 198 },
        propExtra: { x: 182, y: 198 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 142, y: 132 },
        wrist: { x: 162, y: 160 },
        knee: { x: 192, y: 154 },
        ankle: { x: 238, y: 154 },
        propExtra: { x: 238, y: 154 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 142, y: 132 },
        wrist: { x: 162, y: 160 },
        knee: { x: 192, y: 154 },
        ankle: { x: 182, y: 198 },
        propExtra: { x: 182, y: 198 },
      },
    ],
    phaseLabels: ['Bent Stretch', 'Full Lockout', 'Control Down'],
    phaseCues: [
      'Pull hips hard down into seat gripping handles tightly on both sides.',
      'Extend shins forcefully straight out horizontal — squeeze quads 1s.',
      'Lower slow to full deep knee bend for peak lengthened stimulus.',
    ],
    highlights: ['thigh'],
    motionPath: 'M 182 198 Q 222 194 238 154',
    timing: [0.9, 0.9, 2.0, 0.5],
  },

  'walking-lunge': {
    view: 'side',
    scene: 'floor',
    prop: 'dumbbell',
    poses: [
      {
        head: { x: 182, y: 54 },
        shoulder: { x: 178, y: 76 },
        hip: { x: 178, y: 130 },
        elbow: { x: 180, y: 110 },
        wrist: { x: 182, y: 142 },
        knee: { x: 184, y: 166 },
        ankle: { x: 182, y: 204 },
        kneeR: { x: 172, y: 166 },
        ankleR: { x: 168, y: 204 },
        prop: { x: 182, y: 142 },
      },
      {
        head: { x: 196, y: 80 },
        shoulder: { x: 190, y: 102 },
        hip: { x: 184, y: 156 },
        elbow: { x: 190, y: 136 },
        wrist: { x: 192, y: 168 },
        knee: { x: 222, y: 162 },
        ankle: { x: 222, y: 204 },
        kneeR: { x: 152, y: 198 },
        ankleR: { x: 118, y: 194 },
        prop: { x: 192, y: 168 },
      },
      {
        head: { x: 182, y: 54 },
        shoulder: { x: 178, y: 76 },
        hip: { x: 178, y: 130 },
        elbow: { x: 180, y: 110 },
        wrist: { x: 182, y: 142 },
        knee: { x: 184, y: 166 },
        ankle: { x: 182, y: 204 },
        kneeR: { x: 172, y: 166 },
        ankleR: { x: 168, y: 204 },
        prop: { x: 182, y: 142 },
      },
    ],
    phaseLabels: ['Tall Stride', 'Drop Knee', 'Drive Forward'],
    phaseCues: [
      'Hold dumbbells steady at sides with proud chest and braced core.',
      'Step long enough to keep front heel planted; kiss rear knee near floor.',
      'Drive through front heel smoothly up into your next balanced stride.',
    ],
    highlights: ['thigh', 'glute'],
    motionPath: 'M 178 76 Q 190 88 190 102',
    timing: [1.5, 0.4, 1.0, 0.4],
  },

  // ====================== HAMSTRINGS & GLUTES ======================
  'romanian-deadlift': {
    view: 'side',
    scene: 'floor',
    prop: 'barbell',
    poses: [
      {
        head: { x: 180, y: 56 },
        shoulder: { x: 178, y: 78 },
        hip: { x: 176, y: 128 },
        elbow: { x: 182, y: 112 },
        wrist: { x: 186, y: 144 },
        knee: { x: 182, y: 168 },
        ankle: { x: 180, y: 204 },
        prop: { x: 186, y: 144 },
      },
      {
        head: { x: 222, y: 92 },
        shoulder: { x: 202, y: 102 },
        hip: { x: 142, y: 118 },
        elbow: { x: 200, y: 138 },
        wrist: { x: 196, y: 174 },
        knee: { x: 166, y: 164 },
        ankle: { x: 176, y: 204 },
        prop: { x: 196, y: 174 },
      },
      {
        head: { x: 180, y: 56 },
        shoulder: { x: 178, y: 78 },
        hip: { x: 176, y: 128 },
        elbow: { x: 182, y: 112 },
        wrist: { x: 186, y: 144 },
        knee: { x: 182, y: 168 },
        ankle: { x: 180, y: 204 },
        prop: { x: 186, y: 144 },
      },
    ],
    phaseLabels: ['Tall Lockout', 'Hips Back Stretch', 'Snap Hips'],
    phaseCues: [
      'Start tall with lats tight and soft knees locked in slight bend.',
      'Push hips straight backward dragging bar close past thighs to mid-shin.',
      'Drive hips powerfully forward to tall neutral standing lockout.',
    ],
    highlights: ['hamstring', 'glute', 'back'],
    motionPath: 'M 176 128 L 142 118 M 186 144 L 196 174',
    timing: [2.6, 0.9, 1.0, 0.5],
  },

  'seated-leg-curl': {
    view: 'side',
    scene: 'machine-legcurl-seated',
    prop: 'none',
    poses: [
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 124 },
        wrist: { x: 184, y: 138 },
        knee: { x: 194, y: 154 },
        ankle: { x: 240, y: 154 },
        propExtra: { x: 240, y: 154 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 124 },
        wrist: { x: 184, y: 138 },
        knee: { x: 194, y: 154 },
        ankle: { x: 170, y: 198 },
        propExtra: { x: 170, y: 198 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 124 },
        wrist: { x: 184, y: 138 },
        knee: { x: 194, y: 154 },
        ankle: { x: 240, y: 154 },
        propExtra: { x: 240, y: 154 },
      },
    ],
    phaseLabels: ['Long Stretch', 'Curl Under', 'Control Straight'],
    phaseCues: [
      'Clamp thigh pad hard down keeping hips locked in full hamstring stretch.',
      'Drive heels aggressively down & underneath seat — hold squeeze 1s.',
      'Let legs straighten slowly to capture maximum lengthened growth.',
    ],
    highlights: ['hamstring'],
    motionPath: 'M 240 154 Q 218 196 170 198',
    timing: [0.9, 0.9, 2.2, 0.5],
  },

  'lying-leg-curl': {
    view: 'side',
    scene: 'machine-legcurl-lying',
    prop: 'none',
    poses: [
      {
        head: { x: 102, y: 130 },
        shoulder: { x: 126, y: 140 },
        hip: { x: 176, y: 144 },
        elbow: { x: 112, y: 162 },
        wrist: { x: 120, y: 178 },
        knee: { x: 218, y: 146 },
        ankle: { x: 262, y: 146 },
        propExtra: { x: 262, y: 146 },
      },
      {
        head: { x: 102, y: 130 },
        shoulder: { x: 126, y: 140 },
        hip: { x: 176, y: 144 },
        elbow: { x: 112, y: 162 },
        wrist: { x: 120, y: 178 },
        knee: { x: 218, y: 146 },
        ankle: { x: 184, y: 112 },
        propExtra: { x: 184, y: 112 },
      },
      {
        head: { x: 102, y: 130 },
        shoulder: { x: 126, y: 140 },
        hip: { x: 176, y: 144 },
        elbow: { x: 112, y: 162 },
        wrist: { x: 120, y: 178 },
        knee: { x: 218, y: 146 },
        ankle: { x: 262, y: 146 },
        propExtra: { x: 262, y: 146 },
      },
    ],
    phaseLabels: ['Legs Straight', 'Heels to Glutes', 'Lower 3s'],
    phaseCues: [
      'Glue hips firmly down into the pad — resist letting your butt pop up.',
      'Curl ankles smoothly toward glutes and hold a hard 1-second contraction.',
      'Take 3 controlled seconds lowering roller back to full extension.',
    ],
    highlights: ['hamstring'],
    motionPath: 'M 262 146 Q 238 98 184 112',
    timing: [0.9, 0.9, 2.3, 0.5],
  },

  'hip-thrust': {
    view: 'side',
    scene: 'bench-flat',
    prop: 'barbell',
    poses: [
      {
        head: { x: 116, y: 136 },
        shoulder: { x: 134, y: 148 },
        hip: { x: 166, y: 194 },
        elbow: { x: 148, y: 164 },
        wrist: { x: 166, y: 184 },
        knee: { x: 212, y: 164 },
        ankle: { x: 230, y: 204 },
        prop: { x: 166, y: 184 },
      },
      {
        head: { x: 116, y: 124 },
        shoulder: { x: 136, y: 140 },
        hip: { x: 182, y: 142 },
        elbow: { x: 158, y: 140 },
        wrist: { x: 182, y: 134 },
        knee: { x: 226, y: 146 },
        ankle: { x: 230, y: 204 },
        prop: { x: 182, y: 134 },
      },
      {
        head: { x: 116, y: 136 },
        shoulder: { x: 134, y: 148 },
        hip: { x: 166, y: 194 },
        elbow: { x: 148, y: 164 },
        wrist: { x: 166, y: 184 },
        knee: { x: 212, y: 164 },
        ankle: { x: 230, y: 204 },
        prop: { x: 166, y: 184 },
      },
    ],
    phaseLabels: ['Hips Low', 'Bridge & Squeeze', 'Lower Slow'],
    phaseCues: [
      'Lower shoulder blades pinned on bench; tuck chin slightly looking ahead.',
      'Drive through heels into flat horizontal bridge — squeeze glutes 2s!',
      'Avoid over-arching lumbar; hinge cleanly back down under control.',
    ],
    highlights: ['glute', 'hamstring'],
    motionPath: 'M 166 194 L 182 142',
    timing: [1.0, 1.4, 2.0, 0.5],
  },

  'conventional-deadlift': {
    view: 'side',
    scene: 'floor',
    prop: 'barbell',
    poses: [
      {
        head: { x: 210, y: 108 },
        shoulder: { x: 192, y: 120 },
        hip: { x: 146, y: 146 },
        elbow: { x: 190, y: 154 },
        wrist: { x: 188, y: 186 },
        knee: { x: 184, y: 168 },
        ankle: { x: 178, y: 204 },
        prop: { x: 188, y: 186 },
      },
      {
        head: { x: 182, y: 56 },
        shoulder: { x: 178, y: 78 },
        hip: { x: 176, y: 128 },
        elbow: { x: 180, y: 112 },
        wrist: { x: 182, y: 144 },
        knee: { x: 180, y: 168 },
        ankle: { x: 178, y: 204 },
        prop: { x: 182, y: 144 },
      },
      {
        head: { x: 210, y: 108 },
        shoulder: { x: 192, y: 120 },
        hip: { x: 146, y: 146 },
        elbow: { x: 190, y: 154 },
        wrist: { x: 188, y: 186 },
        knee: { x: 184, y: 168 },
        ankle: { x: 178, y: 204 },
        prop: { x: 188, y: 186 },
      },
    ],
    phaseLabels: ['Pull Slack', 'Stand Lockout', 'Reset Floor'],
    phaseCues: [
      'Bar over mid-foot, chest proud, lats packed tight — flat neutral spine.',
      'Push floor away dragging bar straight past shins & thighs to tall lockout.',
      'Hinge hips back cleanly returning bar softly to dead-stop on floor.',
    ],
    highlights: ['hamstring', 'glute', 'back', 'thigh'],
    motionPath: 'M 188 186 L 182 144',
    timing: [1.1, 0.7, 2.0, 0.8],
  },

  // ====================== CALVES ======================
  'standing-calf-raise': {
    view: 'side',
    scene: 'machine-calf-standing',
    prop: 'none',
    poses: [
      {
        head: { x: 180, y: 58 },
        shoulder: { x: 178, y: 80 },
        hip: { x: 178, y: 132 },
        elbow: { x: 194, y: 90 },
        wrist: { x: 182, y: 74 },
        knee: { x: 180, y: 166 },
        ankle: { x: 176, y: 204 },
        toe: { x: 192, y: 192 },
        propExtra: { x: 178, y: 80 },
      },
      {
        head: { x: 180, y: 44 },
        shoulder: { x: 178, y: 66 },
        hip: { x: 178, y: 118 },
        elbow: { x: 194, y: 76 },
        wrist: { x: 182, y: 60 },
        knee: { x: 180, y: 152 },
        ankle: { x: 180, y: 178 },
        toe: { x: 192, y: 192 },
        propExtra: { x: 178, y: 66 },
      },
      {
        head: { x: 180, y: 58 },
        shoulder: { x: 178, y: 80 },
        hip: { x: 178, y: 132 },
        elbow: { x: 194, y: 90 },
        wrist: { x: 182, y: 74 },
        knee: { x: 180, y: 166 },
        ankle: { x: 176, y: 204 },
        toe: { x: 192, y: 192 },
        propExtra: { x: 178, y: 80 },
      },
    ],
    phaseLabels: ['2s Heel Drop', 'Full Peak Rise', 'Lower Slow'],
    phaseCues: [
      'Drop heels below block edge and PAUSE 2 full seconds — kill all bounce!',
      'Drive sharply up through balls of feet squeezing gastrocnemius hard.',
      'Control 3 seconds smoothly back into the deep bottom calf stretch.',
    ],
    highlights: ['calf'],
    motionPath: 'M 178 80 L 178 66',
    timing: [0.9, 1.0, 2.3, 1.6],
  },

  'seated-calf-raise': {
    view: 'side',
    scene: 'machine-calf-seated',
    prop: 'none',
    poses: [
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 122 },
        wrist: { x: 188, y: 136 },
        knee: { x: 194, y: 158 },
        ankle: { x: 190, y: 204 },
        toe: { x: 206, y: 192 },
        propExtra: { x: 194, y: 150 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 122 },
        wrist: { x: 188, y: 122 },
        knee: { x: 194, y: 142 },
        ankle: { x: 194, y: 178 },
        toe: { x: 206, y: 192 },
        propExtra: { x: 194, y: 134 },
      },
      {
        head: { x: 136, y: 76 },
        shoulder: { x: 134, y: 100 },
        hip: { x: 140, y: 154 },
        elbow: { x: 156, y: 122 },
        wrist: { x: 188, y: 136 },
        knee: { x: 194, y: 158 },
        ankle: { x: 190, y: 204 },
        toe: { x: 206, y: 192 },
        propExtra: { x: 194, y: 150 },
      },
    ],
    phaseLabels: ['Deep Stretch', 'Push High', 'Pause Bottom'],
    phaseCues: [
      'Sink heels way below step and hold a calm dead-stop stretch for 2s.',
      'Press through big toes driving thigh pad as high as possible — squeeze 1s.',
      'Lower slow to target the deeper soleus muscle without Achilles bounce.',
    ],
    highlights: ['calf'],
    motionPath: 'M 194 150 L 194 134',
    timing: [0.9, 1.0, 2.2, 1.5],
  },

  // ====================== ABS & CORE ======================
  'cable-crunch': {
    view: 'side',
    scene: 'cable-high-side',
    prop: 'cable-rope',
    cableAnchor: { x: 264, y: 38 },
    poses: [
      {
        head: { x: 192, y: 82 },
        shoulder: { x: 178, y: 100 },
        hip: { x: 162, y: 154 },
        elbow: { x: 202, y: 92 },
        wrist: { x: 204, y: 74 },
        knee: { x: 166, y: 200 },
        ankle: { x: 126, y: 200 },
        prop: { x: 204, y: 74 },
      },
      {
        head: { x: 214, y: 128 },
        shoulder: { x: 196, y: 140 },
        hip: { x: 162, y: 154 },
        elbow: { x: 204, y: 164 },
        wrist: { x: 222, y: 126 },
        knee: { x: 166, y: 200 },
        ankle: { x: 126, y: 200 },
        prop: { x: 222, y: 126 },
      },
      {
        head: { x: 192, y: 82 },
        shoulder: { x: 178, y: 100 },
        hip: { x: 162, y: 154 },
        elbow: { x: 202, y: 92 },
        wrist: { x: 204, y: 74 },
        knee: { x: 166, y: 200 },
        ankle: { x: 126, y: 200 },
        prop: { x: 204, y: 74 },
      },
    ],
    phaseLabels: ['Tall Stretch', 'Curl Spine', 'Open Slow'],
    phaseCues: [
      'Anchor hips straight over knees — lock rope tightly beside temples.',
      'Flex ribcage smoothly DOWN toward pelvis (do NOT sit hips back!).',
      'Return tall letting abs stretch gently before next weighted rep.',
    ],
    highlights: ['abs'],
    motionPath: 'M 178 100 Q 198 116 196 140',
    timing: [1.0, 0.9, 2.2, 0.4],
  },

  'hanging-leg-raise': {
    view: 'side',
    scene: 'pullup-bar',
    prop: 'pullup-handle',
    poses: [
      {
        head: { x: 184, y: 60 },
        shoulder: { x: 180, y: 80 },
        hip: { x: 180, y: 132 },
        elbow: { x: 180, y: 54 },
        wrist: { x: 180, y: 34 },
        knee: { x: 182, y: 168 },
        ankle: { x: 180, y: 200 },
      },
      {
        head: { x: 184, y: 60 },
        shoulder: { x: 180, y: 80 },
        hip: { x: 188, y: 124 },
        elbow: { x: 180, y: 54 },
        wrist: { x: 180, y: 34 },
        knee: { x: 224, y: 118 },
        ankle: { x: 256, y: 98 },
      },
      {
        head: { x: 184, y: 60 },
        shoulder: { x: 180, y: 80 },
        hip: { x: 180, y: 132 },
        elbow: { x: 180, y: 54 },
        wrist: { x: 180, y: 34 },
        knee: { x: 182, y: 168 },
        ankle: { x: 180, y: 200 },
      },
    ],
    phaseLabels: ['Dead Hang', 'Curl Pelvis Up', 'Lower Slow'],
    phaseCues: [
      'Hang tall with zero swinging momentum — brace shoulders lightly down.',
      'Curl pelvis UP toward your chest rather than merely swinging straight legs.',
      'Take 2–3 controlled seconds lowering legs back under strict control.',
    ],
    highlights: ['abs', 'forearm'],
    motionPath: 'M 180 200 Q 252 178 256 98',
    timing: [1.0, 0.8, 2.2, 0.4],
  },

  'ab-wheel-rollout': {
    view: 'side',
    scene: 'floor',
    prop: 'wheel',
    poses: [
      {
        head: { x: 168, y: 124 },
        shoulder: { x: 158, y: 142 },
        hip: { x: 124, y: 156 },
        elbow: { x: 166, y: 168 },
        wrist: { x: 174, y: 194 },
        knee: { x: 124, y: 200 },
        ankle: { x: 84, y: 200 },
        prop: { x: 174, y: 194 },
      },
      {
        head: { x: 222, y: 156 },
        shoulder: { x: 206, y: 172 },
        hip: { x: 154, y: 182 },
        elbow: { x: 230, y: 182 },
        wrist: { x: 254, y: 194 },
        knee: { x: 112, y: 200 },
        ankle: { x: 74, y: 200 },
        prop: { x: 254, y: 194 },
      },
      {
        head: { x: 168, y: 124 },
        shoulder: { x: 158, y: 142 },
        hip: { x: 124, y: 156 },
        elbow: { x: 166, y: 168 },
        wrist: { x: 174, y: 194 },
        knee: { x: 124, y: 200 },
        ankle: { x: 84, y: 200 },
        prop: { x: 174, y: 194 },
      },
    ],
    phaseLabels: ['Tuck Pelvis', 'Full Extension', 'Crunch Back'],
    phaseCues: [
      'Round tailbone slightly under and lock ribs down before rolling out.',
      'Extend only as far as you hold a strong neutral spine — zero hip sag!',
      'Pull back by curling abs tight rather than dragging hips backward first.',
    ],
    highlights: ['abs', 'back'],
    motionPath: 'M 174 194 L 254 194',
    timing: [2.4, 0.7, 1.1, 0.5],
  },

  'cable-woodchopper': {
    view: 'front',
    scene: 'cable-woodchop-front',
    prop: 'cable-handle',
    cableAnchor: { x: 298, y: 42 },
    poses: [
      frontStanding(
        { x: 192, y: 78 },
        { x: 224, y: 64 },
        { x: 222, y: 76 },
        { x: 224, y: 64 }
      ),
      frontStanding(
        { x: 142, y: 124 },
        { x: 128, y: 146 },
        { x: 158, y: 120 },
        { x: 128, y: 146 }
      ),
      frontStanding(
        { x: 192, y: 78 },
        { x: 224, y: 64 },
        { x: 222, y: 76 },
        { x: 224, y: 64 }
      ),
    ],
    phaseLabels: ['High Reach', 'Diagonal Chop', 'Control Return'],
    phaseCues: [
      'Keep arms long holding handle high beside shoulder with tall chest.',
      'Rotate cleanly through ribcage sweeping diagonally down across opposite hip.',
      'Resist cable recoil smoothly back up with strong oblique tension.',
    ],
    highlights: ['abs', 'shoulder'],
    motionPath: 'M 224 64 L 128 146',
    timing: [1.0, 0.7, 2.0, 0.4],
  },
};

/** Smart fallback animation for custom user-created exercises */
export function getExerciseAnimation(exercise: Exercise): ExerciseAnimationSpec {
  const exact = EXERCISE_ANIMATIONS[exercise.id];
  if (exact) return exact;

  const primary = exercise.primaryMuscles[0];
  if (primary === 'chest') return EXERCISE_ANIMATIONS['incline-dumbbell-press'];
  if (primary === 'lats' || primary === 'upper_back') return EXERCISE_ANIMATIONS['chest-supported-row'];
  if (primary === 'biceps') return EXERCISE_ANIMATIONS['ez-bar-curl'];
  if (primary === 'triceps') return EXERCISE_ANIMATIONS['cable-tricep-pushdown'];
  if (primary === 'side_delts') return EXERCISE_ANIMATIONS['dumbbell-lateral-raise'];
  if (primary === 'rear_delts') return EXERCISE_ANIMATIONS['reverse-pec-deck'];
  if (primary === 'front_delts') return EXERCISE_ANIMATIONS['seated-db-shoulder-press'];
  if (primary === 'quads') return EXERCISE_ANIMATIONS['barbell-back-squat'];
  if (primary === 'hamstrings') return EXERCISE_ANIMATIONS['romanian-deadlift'];
  if (primary === 'glutes') return EXERCISE_ANIMATIONS['hip-thrust'];
  if (primary === 'calves') return EXERCISE_ANIMATIONS['standing-calf-raise'];
  if (primary === 'abs' || primary === 'obliques') return EXERCISE_ANIMATIONS['cable-crunch'];
  return EXERCISE_ANIMATIONS['barbell-bench-press'];
}
