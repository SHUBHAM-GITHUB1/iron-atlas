import React, { useId, useState } from 'react';
import type { MuscleId } from '../types';
import { MUSCLE_MAP } from '../data/muscles';
import type { MuscleRecoveryInfo } from '../utils/calculations';

export type BodyMapMode = 'focus' | 'recovery' | 'volume';

interface BodyMapProps {
  mode?: BodyMapMode;
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
  selectedMuscle?: MuscleId | null;
  recoveryData?: Record<MuscleId, MuscleRecoveryInfo>;
  volumeData?: Record<MuscleId, { direct: number; total: number }>;
  onSelectMuscle?: (muscle: MuscleId) => void;
  showFront?: boolean;
  showBack?: boolean;
  compact?: boolean;
  compactHeight?: number;
  interactive?: boolean;
  showLegend?: boolean;
  className?: string;
}

interface MuscleShape {
  id: MuscleId;
  paths: string[];
}

/** Sculpted athletic Front view shapes (viewBox 0 0 220 400) */
const FRONT_SHAPES: MuscleShape[] = [
  {
    id: 'traps',
    paths: [
      'M95,55 L74,69 L85,73 L99,66 Z',
      'M125,55 L146,69 L135,73 L121,66 Z',
    ],
  },
  {
    id: 'front_delts',
    paths: [
      'M74,71 C64,74 58,83 59,97 L72,97 C73,87 77,79 83,75 Z',
      'M146,71 C156,74 162,83 161,97 L148,97 C147,87 143,79 137,75 Z',
    ],
  },
  {
    id: 'side_delts',
    paths: [
      'M59,78 C51,83 48,94 52,107 L60,104 C58,95 60,86 64,80 Z',
      'M161,78 C169,83 172,94 168,107 L160,104 C162,95 160,86 156,80 Z',
    ],
  },
  {
    id: 'chest',
    paths: [
      'M108,78 C99,76 83,78 74,84 C71,94 74,108 82,115 C92,119 103,118 108,112 Z',
      'M112,78 C121,76 137,78 146,84 C149,94 146,108 138,115 C128,119 117,118 112,112 Z',
    ],
  },
  {
    id: 'biceps',
    paths: [
      'M62,108 L52,110 C47,125 46,139 50,151 L62,150 C65,138 66,123 62,108 Z',
      'M158,108 L168,110 C173,125 174,139 170,151 L158,150 C155,138 154,123 158,108 Z',
    ],
  },
  {
    id: 'forearms',
    paths: [
      'M50,155 L42,163 C35,179 31,193 30,204 L41,206 C47,194 55,177 60,157 Z',
      'M170,155 L178,163 C185,179 189,193 190,204 L179,206 C173,194 165,177 160,157 Z',
    ],
  },
  {
    id: 'abs',
    paths: [
      // Upper, mid, lower ab pairs
      'M95,120 L108,120 L108,136 L94,136 Z',
      'M112,120 L125,120 L126,136 L112,136 Z',
      'M94,140 L108,140 L108,157 L95,157 Z',
      'M112,140 L126,140 L125,157 L112,157 Z',
      'M96,161 L108,161 L108,183 L100,188 L97,178 Z',
      'M112,161 L124,161 L123,178 L120,188 L112,183 Z',
    ],
  },
  {
    id: 'obliques',
    paths: [
      'M79,120 L91,122 L91,158 L93,182 L80,175 C77,157 77,138 79,120 Z',
      'M141,120 L129,122 L129,158 L127,182 L140,175 C143,157 143,138 141,120 Z',
    ],
  },
  {
    id: 'lats',
    paths: [
      'M73,104 C70,115 70,126 75,137 L77,118 Z',
      'M147,104 C150,115 150,126 145,137 L143,118 Z',
    ],
  },
  {
    id: 'quads',
    paths: [
      // Left quad (outer sweep + teardrop)
      'M78,195 C68,214 66,244 72,276 L83,281 C87,255 91,231 95,212 L84,199 Z',
      'M96,214 C91,236 89,259 86,281 L99,280 C105,256 107,232 106,207 Z',
      // Right quad
      'M142,195 C152,214 154,244 148,276 L137,281 C133,255 129,231 125,212 L136,199 Z',
      'M124,214 C129,236 131,259 134,281 L121,280 C115,256 113,232 114,207 Z',
    ],
  },
  {
    id: 'calves',
    paths: [
      'M74,300 C69,316 70,335 77,358 L87,359 C93,337 94,316 90,300 Z',
      'M146,300 C151,316 150,335 143,358 L133,359 C127,337 126,316 130,300 Z',
    ],
  },
];

/** Sculpted athletic Back view shapes (viewBox 0 0 220 400) */
const BACK_SHAPES: MuscleShape[] = [
  {
    id: 'traps',
    paths: [
      'M110,54 L94,59 L76,72 L96,95 L110,104 L124,95 L144,72 L126,59 Z',
    ],
  },
  {
    id: 'rear_delts',
    paths: [
      'M74,73 C65,76 60,84 59,97 L75,98 C78,90 80,82 81,77 Z',
      'M146,73 C155,76 160,84 161,97 L145,98 C142,90 140,82 139,77 Z',
    ],
  },
  {
    id: 'side_delts',
    paths: [
      'M59,78 C51,83 48,94 52,107 L60,104 C58,95 60,86 64,80 Z',
      'M161,78 C169,83 172,94 168,107 L160,104 C162,95 160,86 156,80 Z',
    ],
  },
  {
    id: 'upper_back',
    paths: [
      'M78,96 L94,98 L108,108 L108,136 L90,130 L80,114 Z',
      'M142,96 L126,98 L112,108 L112,136 L130,130 L140,114 Z',
    ],
  },
  {
    id: 'lats',
    paths: [
      'M74,104 C69,119 72,139 81,158 L95,163 L98,136 L80,116 Z',
      'M146,104 C151,119 148,139 139,158 L125,163 L122,136 L140,116 Z',
    ],
  },
  {
    id: 'lower_back',
    paths: [
      'M99,140 L108,140 L108,175 L96,178 L96,162 Z',
      'M112,140 L121,140 L124,162 L124,178 L112,175 Z',
    ],
  },
  {
    id: 'triceps',
    paths: [
      'M62,107 L51,111 C46,125 46,141 51,153 L64,151 C66,136 66,121 62,107 Z',
      'M158,107 L169,111 C174,125 174,141 169,153 L156,151 C154,136 154,121 158,107 Z',
    ],
  },
  {
    id: 'forearms',
    paths: [
      'M50,156 L42,163 C35,179 31,193 30,204 L41,206 C47,194 55,177 60,157 Z',
      'M170,156 L178,163 C185,179 189,193 190,204 L179,206 C173,194 165,177 160,157 Z',
    ],
  },
  {
    id: 'glutes',
    paths: [
      'M83,179 C75,188 73,205 79,219 C88,224 101,222 108,214 L108,180 Z',
      'M137,179 C145,188 147,205 141,219 C132,224 119,222 112,214 L112,180 Z',
    ],
  },
  {
    id: 'hamstrings',
    paths: [
      'M78,223 C71,241 72,264 78,283 L90,285 C98,266 102,243 103,221 Z',
      'M142,223 C149,241 148,264 142,283 L130,285 C122,266 118,243 117,221 Z',
    ],
  },
  {
    id: 'calves',
    paths: [
      'M75,300 C69,317 70,336 77,358 L89,359 C96,337 96,317 91,299 Z',
      'M145,300 C151,317 150,336 143,358 L131,359 C124,337 124,317 129,299 Z',
    ],
  },
];

function BaseSilhouette() {
  return (
    <g className="pointer-events-none">
      {/* Head */}
      <ellipse cx="110" cy="30" rx="16.5" ry="20" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="1.2" />
      {/* Neck */}
      <path d="M98,46 L122,46 L124,62 L96,62 Z" fill="var(--bg-elevated)" />
      {/* Torso / hips base frame */}
      <path
        d="M73,68 C58,73 48,86 48,104 L46,149 L30,204 L23,218 L32,223 L42,208 L64,154 L72,126 L75,182 L68,236 L72,292 L69,324 L75,367 L69,383 L86,385 L92,367 L96,320 L103,280 L110,208 L117,280 L124,320 L128,367 L134,385 L151,383 L145,367 L151,324 L148,292 L152,236 L145,182 L148,126 L156,154 L178,208 L188,223 L197,218 L190,204 L174,149 L172,104 C172,86 162,73 147,68 L125,58 L95,58 Z"
        fill="var(--bg-elevated)"
        stroke="var(--border-strong)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Knee caps / ankles */}
      <ellipse cx="86" cy="291" rx="8.5" ry="7" fill="var(--muscle-idle)" opacity="0.55" />
      <ellipse cx="134" cy="291" rx="8.5" ry="7" fill="var(--muscle-idle)" opacity="0.55" />
    </g>
  );
}

export const BodyMap: React.FC<BodyMapProps> = ({
  mode = 'focus',
  primaryMuscles = [],
  secondaryMuscles = [],
  selectedMuscle = null,
  recoveryData,
  volumeData,
  onSelectMuscle,
  showFront = true,
  showBack = true,
  compact = false,
  compactHeight = 82,
  interactive = true,
  showLegend = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `atlasGlow-${uid}`;
  const glowSoftId = `atlasGlowSoft-${uid}`;
  const [hovered, setHovered] = useState<MuscleId | null>(null);

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles);

  const getFill = (id: MuscleId): string => {
    if (selectedMuscle === id) return '#C6F135';
    if (mode === 'focus') {
      if (primarySet.has(id)) return '#C6F135';
      if (secondarySet.has(id)) return '#F59E0B';
      return 'var(--muscle-idle)';
    }
    if (mode === 'recovery' && recoveryData) {
      const info = recoveryData[id];
      if (!info) return 'var(--muscle-idle)';
      if (info.status === 'fatigued') return '#F43F5E';
      if (info.status === 'recovering') return '#F59E0B';
      if (info.status === 'ready') return '#22C55E';
      return 'var(--muscle-idle)';
    }
    if (mode === 'volume' && volumeData) {
      const vol = volumeData[id]?.total ?? 0;
      const meta = MUSCLE_MAP[id];
      if (vol <= 0.1) return 'var(--muscle-idle)';
      if (vol < meta.mev) return '#38BDF8';
      if (vol <= meta.mrv) return '#C6F135';
      return '#F43F5E';
    }
    return 'var(--muscle-idle)';
  };

  const getOpacity = (id: MuscleId): number => {
    if (hovered && hovered !== id && interactive) return 0.72;
    if (mode === 'focus') {
      if (primarySet.has(id) || selectedMuscle === id) return 0.96;
      if (secondarySet.has(id)) return 0.86;
      return 0.9;
    }
    return 0.92;
  };

  const getGlowFilter = (id: MuscleId): string | undefined => {
    if (compact) return undefined;
    if (selectedMuscle === id || hovered === id) return `url(#${glowId})`;
    if (mode === 'focus' && primarySet.has(id)) return `url(#${glowSoftId})`;
    return undefined;
  };

  const renderFigure = (label: string, shapes: MuscleShape[]) => (
    <div className={compact ? 'flex items-center justify-center shrink-0' : 'flex flex-1 min-w-0 flex-col items-center'}>
      <svg
        viewBox="0 0 220 398"
        style={compact ? { height: `${compactHeight}px`, width: `${Math.round(compactHeight * 0.553)}px` } : undefined}
        className={
          compact
            ? 'block shrink-0 select-none'
            : 'block w-full max-w-[168px] h-auto max-h-[320px] select-none'
        }
        role="img"
        aria-label={`${label} human body muscle map`}
      >
        {!compact && (
          <defs>
            <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={glowSoftId} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.0" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        )}
        <BaseSilhouette />
        {shapes.map((shape) => {
          const fill = getFill(shape.id);
          const isHighlighted = selectedMuscle === shape.id || hovered === shape.id;
          return (
            <g
              key={`${label}-${shape.id}`}
              filter={getGlowFilter(shape.id)}
              role={interactive && onSelectMuscle ? 'button' : undefined}
              tabIndex={interactive && onSelectMuscle ? 0 : undefined}
              aria-label={interactive && onSelectMuscle ? `Select ${MUSCLE_MAP[shape.id].label}` : undefined}
              className={interactive && onSelectMuscle ? 'cursor-pointer outline-none transition-all duration-150 focus-visible:opacity-100' : 'transition-all duration-150'}
              onMouseEnter={() => interactive && setHovered(shape.id)}
              onMouseLeave={() => interactive && setHovered(null)}
              onFocus={() => interactive && setHovered(shape.id)}
              onBlur={() => interactive && setHovered(null)}
              onClick={() => interactive && onSelectMuscle?.(shape.id)}
              onKeyDown={(e) => {
                if (interactive && onSelectMuscle && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelectMuscle(shape.id);
                }
              }}
            >
              {shape.paths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill={fill}
                  fillOpacity={getOpacity(shape.id)}
                  stroke={isHighlighted ? 'var(--text-primary)' : 'var(--muscle-stroke)'}
                  strokeWidth={isHighlighted ? 1.6 : 1.15}
                  strokeLinejoin="round"
                />
              ))}
            </g>
          );
        })}
      </svg>
      {!compact && (
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
          {label}
        </span>
      )}
    </div>
  );

  const activeInfo = hovered ? MUSCLE_MAP[hovered] : null;
  const activeRecovery = hovered && recoveryData ? recoveryData[hovered] : null;
  const activeVolume = hovered && volumeData ? volumeData[hovered] : null;

  return (
    <div className={`relative flex w-full flex-col items-center ${className}`}>
      <div
        className={`flex w-full items-center justify-center ${
          compact ? 'gap-1' : 'gap-2 sm:gap-4 max-w-[380px]'
        }`}
      >
        {showFront && renderFigure('Front', FRONT_SHAPES)}
        {showBack && renderFigure('Back', BACK_SHAPES)}
      </div>

      {/* Subtle live hover status pill */}
      {interactive && !compact && (
        <div className="mt-3 flex h-7 items-center justify-center">
          {activeInfo ? (
            <div className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] shadow-lg">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getFill(activeInfo.id) }}
              />
              <span>{activeInfo.label}</span>
              {mode === 'recovery' && activeRecovery && (
                <span className="font-mono-num text-[var(--text-secondary)]">
                  · {activeRecovery.recoveryPct}% ready · {activeRecovery.weeklySets} sets/wk
                </span>
              )}
              {mode === 'volume' && activeVolume && (
                <span className="font-mono-num text-[var(--text-secondary)]">
                  · {activeVolume.total.toFixed(1).replace(/\.0$/, '')} / {activeInfo.mavMin}–{activeInfo.mavMax} sets
                </span>
              )}
              {mode === 'focus' && primarySet.has(activeInfo.id) && (
                <span className="text-[#C6F135]">· Primary</span>
              )}
              {mode === 'focus' && !primarySet.has(activeInfo.id) && secondarySet.has(activeInfo.id) && (
                <span className="text-amber-400">· Secondary</span>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">
              {onSelectMuscle ? 'Click any muscle to inspect' : 'Hover any muscle for details'}
            </span>
          )}
        </div>
      )}

      {showLegend && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
          {mode === 'focus' && (
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C6F135]" /> Primary Target
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Secondary
              </span>
            </>
          )}
          {mode === 'recovery' && (
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Ready
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Recovering
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Fatigued
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--muscle-idle)]" /> Fresh
              </span>
            </>
          )}
          {mode === 'volume' && (
            <>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> Below MEV
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C6F135]" /> Optimal Zone
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Above MRV
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
