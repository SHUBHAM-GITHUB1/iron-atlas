import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Play, Pause, Gauge, Eye, FlipHorizontal2 } from 'lucide-react';
import type { Exercise } from '../types';
import {
  getExerciseAnimation,
  type EquipmentScene,
  type ExerciseAnimationSpec,
  type HighlightPart,
  type Pose,
  type PropType,
  type Vec2,
} from '../data/exerciseAnimations';

interface ExerciseFormDemoProps {
  exercise: Exercise;
  compact?: boolean;
  className?: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Vec2 | undefined, b: Vec2 | undefined, t: number): Vec2 | undefined {
  if (!a || !b) return a ?? b;
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function interpolatePose(a: Pose, b: Pose, rawT: number): Pose {
  const t = easeInOutCubic(Math.max(0, Math.min(1, rawT)));
  return {
    head: lerpPt(a.head, b.head, t)!,
    shoulder: lerpPt(a.shoulder, b.shoulder, t)!,
    hip: lerpPt(a.hip, b.hip, t)!,
    elbow: lerpPt(a.elbow, b.elbow, t)!,
    wrist: lerpPt(a.wrist, b.wrist, t)!,
    knee: lerpPt(a.knee, b.knee, t)!,
    ankle: lerpPt(a.ankle, b.ankle, t)!,
    toe: lerpPt(a.toe, b.toe, t),
    shoulderR: lerpPt(a.shoulderR, b.shoulderR, t),
    elbowR: lerpPt(a.elbowR, b.elbowR, t),
    wristR: lerpPt(a.wristR, b.wristR, t),
    kneeR: lerpPt(a.kneeR, b.kneeR, t),
    ankleR: lerpPt(a.ankleR, b.ankleR, t),
    prop: lerpPt(a.prop, b.prop, t),
    propExtra: lerpPt(a.propExtra, b.propExtra, t),
  };
}

/** Tapered athletic capsule bone between p1 and p2 with live tension glow */
function Limb({
  a,
  b,
  width,
  color,
  highlight = false,
  tension = 0.5,
  glowFilter,
  stroke = '#0B0D10',
}: {
  a: Vec2;
  b: Vec2;
  width: number;
  color: string;
  highlight?: boolean;
  tension?: number;
  glowFilter?: string;
  stroke?: string;
}) {
  const pulseWidth = Math.max(4, width * (0.48 + tension * 0.16));
  const pulseOpacity = 0.62 + tension * 0.34;
  return (
    <g>
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={stroke}
        strokeWidth={width + 2.4}
        strokeLinecap="round"
      />
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      {highlight && (
        <line
          x1={lerp(a.x, b.x, 0.15)}
          y1={lerp(a.y, b.y, 0.15)}
          x2={lerp(a.x, b.x, 0.85)}
          y2={lerp(a.y, b.y, 0.85)}
          stroke="#C6F135"
          strokeWidth={pulseWidth}
          strokeLinecap="round"
          opacity={pulseOpacity}
          filter={glowFilter}
        />
      )}
    </g>
  );
}

/** Renders recognizable matte-obsidian gym equipment behind the athlete */
function renderEquipment(scene: EquipmentScene, pose: Pose, spec: ExerciseAnimationSpec) {
  const steel = '#2B3340';
  const steelHi = '#414C5E';
  const pad = '#1C222B';
  const padHi = '#323B4B';
  const px = pose.propExtra;

  switch (scene) {
    case 'bench-flat':
      return (
        <g>
          <rect x="116" y="66" width="6" height="140" rx="2" fill={steel} />
          <rect x="112" y="96" width="12" height="5" rx="1" fill={steelHi} />
          <rect x="128" y="154" width="6" height="52" rx="2" fill={steel} />
          <rect x="196" y="154" width="6" height="52" rx="2" fill={steel} />
          <rect x="116" y="201" width="102" height="5" rx="2" fill={steel} />
          <rect x="102" y="147" width="114" height="11" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
        </g>
      );

    case 'bench-incline':
      return (
        <g>
          <rect x="112" y="201" width="108" height="5" rx="2" fill={steel} />
          <line x1="158" y1="202" x2="152" y2="148" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="204" y1="202" x2="196" y2="162" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="126" y1="116" x2="180" y2="158" stroke={padHi} strokeWidth="13" strokeLinecap="round" />
          <line x1="126" y1="116" x2="180" y2="158" stroke={pad} strokeWidth="10" strokeLinecap="round" />
          <rect x="178" y="155" width="38" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
        </g>
      );

    case 'bench-vertical':
      return (
        <g>
          <rect x="150" y="158" width="60" height="48" rx="4" fill={steel} opacity="0.55" />
          <rect x="158" y="74" width="44" height="84" rx="10" fill={pad} stroke={padHi} strokeWidth="1.4" />
          <rect x="152" y="152" width="56" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
        </g>
      );

    case 'smith-incline':
      return (
        <g>
          <line x1="168" y1="22" x2="158" y2="206" stroke={steelHi} strokeWidth="5" strokeLinecap="round" />
          <line x1="194" y1="22" x2="184" y2="206" stroke={steel} strokeWidth="4" strokeLinecap="round" />
          <rect x="148" y="22" width="54" height="5" rx="2" fill={steelHi} />
          <rect x="116" y="201" width="104" height="5" rx="2" fill={steel} />
          <line x1="126" y1="116" x2="182" y2="158" stroke={padHi} strokeWidth="13" strokeLinecap="round" />
          <line x1="126" y1="116" x2="182" y2="158" stroke={pad} strokeWidth="10" strokeLinecap="round" />
          <rect x="178" y="155" width="36" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
        </g>
      );

    case 'rack-squat':
      return (
        <g>
          <rect x="144" y="28" width="6" height="178" rx="2" fill={steel} />
          <rect x="218" y="28" width="6" height="178" rx="2" fill={steel} />
          <rect x="140" y="28" width="88" height="6" rx="2" fill={steelHi} />
          <line x1="146" y1="152" x2="220" y2="152" stroke={steelHi} strokeWidth="3.5" strokeDasharray="6 4" opacity="0.6" />
          <rect x="148" y="76" width="10" height="5" rx="1" fill="#C6F135" opacity="0.45" />
        </g>
      );

    case 'pullup-bar':
      return (
        <g>
          <rect x="108" y="30" width="6" height="176" rx="2" fill={steel} opacity="0.7" />
          <rect x="246" y="30" width="6" height="176" rx="2" fill={steel} opacity="0.7" />
          <rect x="106" y="30" width="148" height="6" rx="3" fill={steelHi} />
        </g>
      );

    case 'dip-bars':
      return (
        <g>
          <line x1="164" y1="122" x2="164" y2="206" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="196" y1="122" x2="196" y2="206" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="148" y1="122" x2="212" y2="122" stroke={steelHi} strokeWidth="7" strokeLinecap="round" />
        </g>
      );

    case 'hyper-bench':
      return (
        <g>
          <line x1="100" y1="198" x2="176" y2="198" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="102" y1="198" x2="156" y2="124" stroke={steelHi} strokeWidth="6" strokeLinecap="round" />
          <rect x="144" y="120" width="22" height="12" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <circle cx="102" cy="190" r="7" fill={pad} stroke={padHi} strokeWidth="1.5" />
        </g>
      );

    case 'cable-high-side':
    case 'cable-mid-side':
    case 'cable-low-side':
    case 'cable-overhead-side': {
      const towerX = scene === 'cable-low-side' || scene === 'cable-overhead-side' ? 68 : scene === 'cable-high-side' ? (spec.cableAnchor?.x ?? 276) : 292;
      const anchor = spec.cableAnchor ?? { x: towerX, y: 40 };
      const target = pose.prop ?? pose.wrist;
      // Moving weight stack indicator rises when user pulls!
      const stackLift = Math.max(0, Math.min(26, (Math.hypot(target.x - anchor.x, target.y - anchor.y) - 90) * 0.25));
      return (
        <g>
          <rect x={anchor.x - 10} y="24" width="20" height="182" rx="4" fill={steel} opacity="0.6" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={anchor.x - 7}
              y={132 + i * 10 - stackLift}
              width="14"
              height="6"
              rx="1"
              fill={i === 0 ? '#C6F135' : '#171C24'}
              opacity={i === 0 ? 0.55 : 1}
            />
          ))}
          <circle cx={anchor.x} cy={anchor.y} r="7" fill={steelHi} stroke="#0B0D10" strokeWidth="1.5" />
          <circle cx={anchor.x} cy={anchor.y} r="2.5" fill="#C6F135" />
          <line x1={anchor.x} y1={anchor.y} x2={target.x} y2={target.y} stroke="#94A3B8" strokeWidth="1.8" />
        </g>
      );
    }

    case 'cable-dual-front': {
      const aL = spec.cableAnchor ?? { x: 46, y: 44 };
      const aR = spec.cableAnchorR ?? { x: 314, y: 44 };
      return (
        <g>
          <rect x="34" y="24" width="16" height="182" rx="4" fill={steel} opacity="0.65" />
          <rect x="310" y="24" width="16" height="182" rx="4" fill={steel} opacity="0.65" />
          <circle cx={aL.x} cy={aL.y} r="6" fill={steelHi} />
          <circle cx={aR.x} cy={aR.y} r="6" fill={steelHi} />
          <line x1={aL.x} y1={aL.y} x2={pose.wrist.x} y2={pose.wrist.y} stroke="#94A3B8" strokeWidth="1.8" />
          {pose.wristR && (
            <line x1={aR.x} y1={aR.y} x2={pose.wristR.x} y2={pose.wristR.y} stroke="#94A3B8" strokeWidth="1.8" />
          )}
        </g>
      );
    }

    case 'cable-side-front': {
      const a = spec.cableAnchor ?? { x: 76, y: 170 };
      const target = pose.wristR ?? pose.wrist;
      return (
        <g>
          <rect x="64" y="28" width="16" height="178" rx="4" fill={steel} opacity="0.65" />
          <circle cx={a.x} cy={a.y} r="6" fill={steelHi} />
          <circle cx={a.x} cy={a.y} r="2.2" fill="#C6F135" />
          <line x1={a.x} y1={a.y} x2={target.x} y2={target.y} stroke="#94A3B8" strokeWidth="1.8" />
        </g>
      );
    }

    case 'cable-woodchop-front': {
      const a = spec.cableAnchor ?? { x: 298, y: 42 };
      const target = pose.wristR ?? pose.wrist;
      return (
        <g>
          <rect x="292" y="24" width="16" height="182" rx="4" fill={steel} opacity="0.65" />
          <circle cx={a.x} cy={a.y} r="6" fill={steelHi} />
          <line x1={a.x} y1={a.y} x2={target.x} y2={target.y} stroke="#94A3B8" strokeWidth="1.8" />
        </g>
      );
    }

    case 'lat-pulldown-front': {
      const a = spec.cableAnchor ?? { x: 180, y: 20 };
      return (
        <g>
          <rect x="172" y="14" width="16" height="192" rx="4" fill={steel} opacity="0.4" />
          <rect x="150" y="152" width="60" height="52" rx="4" fill={steel} opacity="0.65" />
          <rect x="142" y="148" width="76" height="10" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <circle cx={a.x} cy={a.y} r="5.5" fill={steelHi} />
          <line x1={a.x} y1={a.y} x2={pose.prop?.x ?? 180} y2={pose.prop?.y ?? pose.wrist.y} stroke="#94A3B8" strokeWidth="1.8" />
        </g>
      );
    }

    case 'seated-row': {
      const a = spec.cableAnchor ?? { x: 292, y: 138 };
      return (
        <g>
          <rect x="282" y="34" width="18" height="172" rx="4" fill={steel} opacity="0.6" />
          <rect x="108" y="164" width="90" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="122" y="174" width="6" height="32" fill={steel} />
          <line x1={258} y1={144} x2={258} y2={204} stroke={steelHi} strokeWidth="6" strokeLinecap="round" />
          <circle cx={a.x} cy={a.y} r="6" fill={steelHi} />
          <line x1={a.x} y1={a.y} x2={pose.wrist.x} y2={pose.wrist.y} stroke="#94A3B8" strokeWidth="1.8" />
        </g>
      );
    }

    case 'machine-chest':
      return (
        <g>
          <rect x="116" y="76" width="12" height="78" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="116" y="158" width="58" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="102" y="201" width="108" height="5" rx="2" fill={steel} />
          <rect x="112" y="60" width="6" height="142" fill={steel} />
          <line x1="115" y1="74" x2={pose.wrist.x} y2={pose.wrist.y} stroke={steelHi} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );

    case 'machine-row':
      return (
        <g>
          <rect x="192" y="92" width="12" height="54" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="142" y="154" width="54" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <line x1="198" y1="146" x2="216" y2="204" stroke={steel} strokeWidth="6" strokeLinecap="round" />
          <line x1="234" y1="68" x2={pose.wrist.x} y2={pose.wrist.y} stroke={steelHi} strokeWidth="4.5" strokeLinecap="round" />
          <rect x="230" y="62" width="8" height="144" rx="2" fill={steel} opacity="0.7" />
        </g>
      );

    case 'machine-pecdeck':
      return (
        <g>
          <rect x="166" y="68" width="28" height="86" rx="8" fill={pad} stroke={padHi} strokeWidth="1.3" />
          <rect x="150" y="156" width="60" height="48" rx="4" fill={steel} opacity="0.5" />
          <line x1="142" y1="42" x2={pose.wrist.x} y2={pose.wrist.y} stroke={steelHi} strokeWidth="4" strokeLinecap="round" />
          {pose.wristR && (
            <line x1="218" y1="42" x2={pose.wristR.x} y2={pose.wristR.y} stroke={steelHi} strokeWidth="4" strokeLinecap="round" />
          )}
          <rect x="132" y="38" width="96" height="6" rx="2" fill={steel} />
        </g>
      );

    case 'machine-hack':
      return (
        <g>
          <line x1="120" y1="42" x2="196" y2="204" stroke={steelHi} strokeWidth="6" strokeLinecap="round" />
          {px && (
            <line
              x1={px.x - 10}
              y1={px.y - 6}
              x2={px.x + 18}
              y2={px.y + 52}
              stroke={pad}
              strokeWidth="12"
              strokeLinecap="round"
            />
          )}
          <line x1="196" y1="204" x2="244" y2="188" stroke={steelHi} strokeWidth="8" strokeLinecap="round" />
        </g>
      );

    case 'machine-legpress':
      return (
        <g>
          <line x1="94" y1="112" x2="138" y2="184" stroke={pad} strokeWidth="13" strokeLinecap="round" />
          <rect x="128" y="180" width="44" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <line x1="176" y1="154" x2="266" y2="68" stroke={steel} strokeWidth="5" strokeLinecap="round" />
          {px && (
            <g>
              <line x1={px.x - 12} y1={px.y - 16} x2={px.x + 16} y2={px.y + 18} stroke={steelHi} strokeWidth="9" strokeLinecap="round" />
              <circle cx={px.x + 14} cy={px.y - 14} r="13" fill="#2A313E" stroke="#C6F135" strokeWidth="1.4" opacity="0.85" />
            </g>
          )}
        </g>
      );

    case 'machine-legext':
    case 'machine-legcurl-seated':
      return (
        <g>
          <rect x="116" y="80" width="12" height="78" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="120" y="158" width="68" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="126" y="168" width="6" height="36" fill={steel} />
          <circle cx="192" cy="154" r="6" fill={steelHi} />
          {px && (
            <g>
              <line x1="192" y1="154" x2={px.x} y2={px.y} stroke={steelHi} strokeWidth="4.5" strokeLinecap="round" />
              <circle cx={px.x} cy={px.y} r="7" fill={pad} stroke="#C6F135" strokeWidth="1.5" />
            </g>
          )}
        </g>
      );

    case 'machine-legcurl-lying':
      return (
        <g>
          <rect x="108" y="148" width="122" height="11" rx="5" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="124" y="159" width="6" height="46" fill={steel} />
          <rect x="206" y="159" width="6" height="46" fill={steel} />
          <circle cx="218" cy="146" r="5" fill={steelHi} />
          {px && (
            <g>
              <line x1="218" y1="146" x2={px.x} y2={px.y} stroke={steelHi} strokeWidth="4" strokeLinecap="round" />
              <circle cx={px.x} cy={px.y} r="7" fill={pad} stroke="#C6F135" strokeWidth="1.5" />
            </g>
          )}
        </g>
      );

    case 'machine-calf-standing':
      return (
        <g>
          <rect x="184" y="192" width="34" height="14" rx="2" fill={steelHi} />
          {px && (
            <rect x={px.x - 14} y={px.y - 12} width="28" height="11" rx="4" fill={pad} stroke={padHi} strokeWidth="1.5" />
          )}
        </g>
      );

    case 'machine-calf-seated':
      return (
        <g>
          <rect x="116" y="158" width="52" height="10" rx="4" fill={pad} stroke={padHi} strokeWidth="1.2" />
          <rect x="126" y="168" width="6" height="36" fill={steel} />
          <rect x="198" y="192" width="30" height="14" rx="2" fill={steelHi} />
          {px && (
            <rect x={px.x - 14} y={px.y - 8} width="28" height="10" rx="4" fill={pad} stroke="#C6F135" strokeWidth="1.4" />
          )}
        </g>
      );

    default:
      return null;
  }
}

/** Renders barbells, plates, dumbbells, EZ bars, cables, wheels */
function renderProp(prop: PropType, pose: Pose, view: 'side' | 'front' | 'back') {
  const anchor = pose.prop ?? pose.wrist;

  if (prop === 'barbell' || prop === 'barbell-small') {
    const r = prop === 'barbell' ? 17 : 12;
    if (view === 'front') {
      return (
        <g>
          <line x1={anchor.x - 74} y1={anchor.y} x2={anchor.x + 74} y2={anchor.y} stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
          <rect x={anchor.x - 68} y={anchor.y - r} width="8" height={r * 2} rx="2" fill="#EF4444" stroke="#0B0D10" strokeWidth="1.2" />
          <rect x={anchor.x - 58} y={anchor.y - (r - 3)} width="6" height={(r - 3) * 2} rx="1.5" fill="#3B82F6" stroke="#0B0D10" strokeWidth="1.2" />
          <rect x={anchor.x + 60} y={anchor.y - r} width="8" height={r * 2} rx="2" fill="#EF4444" stroke="#0B0D10" strokeWidth="1.2" />
          <rect x={anchor.x + 52} y={anchor.y - (r - 3)} width="6" height={(r - 3) * 2} rx="1.5" fill="#3B82F6" stroke="#0B0D10" strokeWidth="1.2" />
        </g>
      );
    }
    return (
      <g>
        <circle cx={anchor.x} cy={anchor.y} r={r} fill="#1F2937" stroke="#0B0D10" strokeWidth="2" />
        <circle cx={anchor.x} cy={anchor.y} r={r * 0.65} fill="none" stroke={prop === 'barbell' ? '#EF4444' : '#3B82F6'} strokeWidth="2.5" opacity="0.9" />
        <circle cx={anchor.x} cy={anchor.y} r="3.5" fill="#CBD5E1" />
      </g>
    );
  }

  if (prop === 'ez-bar') {
    return (
      <g>
        <circle cx={anchor.x} cy={anchor.y} r="10.5" fill="#1F2937" stroke="#94A3B8" strokeWidth="1.8" />
        <circle cx={anchor.x} cy={anchor.y} r="3" fill="#CBD5E1" />
      </g>
    );
  }

  if (prop === 'dumbbell') {
    return (
      <g>
        <rect x={anchor.x - 9} y={anchor.y - 6} width="6" height="12" rx="1.5" fill="#475569" stroke="#0B0D10" strokeWidth="1" />
        <rect x={anchor.x + 3} y={anchor.y - 6} width="6" height="12" rx="1.5" fill="#475569" stroke="#0B0D10" strokeWidth="1" />
        <line x1={anchor.x - 3} y1={anchor.y} x2={anchor.x + 3} y2={anchor.y} stroke="#E2E8F0" strokeWidth="3" />
      </g>
    );
  }

  if (prop === 'dumbbell-pair') {
    const drawDb = (pt: Vec2) => (
      <g>
        <rect x={pt.x - 9} y={pt.y - 5} width="5" height="10" rx="1.5" fill="#64748B" stroke="#0B0D10" strokeWidth="1" />
        <rect x={pt.x + 4} y={pt.y - 5} width="5" height="10" rx="1.5" fill="#64748B" stroke="#0B0D10" strokeWidth="1" />
        <line x1={pt.x - 4} y1={pt.y} x2={pt.x + 4} y2={pt.y} stroke="#E2E8F0" strokeWidth="2.8" />
      </g>
    );
    return (
      <g>
        {drawDb(pose.wrist)}
        {pose.wristR && drawDb(pose.wristR)}
      </g>
    );
  }

  if (prop === 'cable-handle' || prop === 'cable-rope') {
    const drawH = (pt: Vec2) => (
      <circle cx={pt.x} cy={pt.y} r="4.5" fill="#CBD5E1" stroke="#0B0D10" strokeWidth="1.2" />
    );
    return (
      <g>
        {drawH(pose.wrist)}
        {pose.wristR && drawH(pose.wristR)}
      </g>
    );
  }

  if (prop === 'lat-bar') {
    return (
      <line
        x1={pose.wrist.x - 10}
        y1={pose.wrist.y}
        x2={(pose.wristR?.x ?? pose.wrist.x) + 10}
        y2={pose.wristR?.y ?? pose.wrist.y}
        stroke="#CBD5E1"
        strokeWidth="4"
        strokeLinecap="round"
      />
    );
  }

  if (prop === 'weight-belt') {
    return (
      <g>
        <line x1={pose.hip.x + (view === 'front' ? 12 : 0)} y1={pose.hip.y} x2={anchor.x} y2={anchor.y - 10} stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="2 2" />
        <circle cx={anchor.x} cy={anchor.y} r="10" fill="#1F2937" stroke="#EAB308" strokeWidth="2" />
      </g>
    );
  }

  if (prop === 'wheel') {
    return (
      <g>
        <circle cx={anchor.x} cy={anchor.y} r="10" fill="#1E293B" stroke="#C6F135" strokeWidth="2.5" />
        <circle cx={anchor.x} cy={anchor.y} r="3" fill="#CBD5E1" />
      </g>
    );
  }

  return null;
}

export const ExerciseFormDemo: React.FC<ExerciseFormDemoProps> = ({
  exercise,
  compact = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `formGlow-${uid}`;
  const spec = useMemo(() => getExerciseAnimation(exercise), [exercise]);

  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [lockedPhase, setLockedPhase] = useState<number | null>(null);
  const [cycleProgress, setCycleProgress] = useState(0); // 0..1 across full loop
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const timing = spec.timing ?? [1.8, 0.7, 1.2, 0.5];
  const totalSec = timing[0] + timing[1] + timing[2] + timing[3];

  // Reset cleanly on exercise change
  useEffect(() => {
    setLockedPhase(null);
    setCycleProgress(0);
    setPlaying(true);
    setMirrored(false);
    lastTsRef.current = null;
  }, [exercise.id]);

  // Smooth tempo-synced RAF loop
  useEffect(() => {
    if (!playing || lockedPhase !== null) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.08, (ts - lastTsRef.current) / 1000) * (slowMo ? 0.5 : 1);
      lastTsRef.current = ts;
      setCycleProgress((prev) => (prev + dt / totalSec) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, lockedPhase, slowMo, totalSec]);

  // Compute current pose, active phase index, and muscular tension pulse (0..1)
  const { pose, activePhase, tension } = useMemo(() => {
    if (lockedPhase !== null) {
      return {
        pose: spec.poses[lockedPhase],
        activePhase: lockedPhase,
        tension: lockedPhase === 1 ? 1 : 0.35,
      };
    }
    const elapsed = cycleProgress * totalSec;
    const [d01, h1, d12] = timing;
    if (elapsed < d01) {
      const t = elapsed / Math.max(0.01, d01);
      return {
        pose: interpolatePose(spec.poses[0], spec.poses[1], t),
        activePhase: t > 0.65 ? 1 : 0,
        tension: t,
      };
    }
    if (elapsed < d01 + h1) {
      return { pose: spec.poses[1], activePhase: 1, tension: 1 };
    }
    if (elapsed < d01 + h1 + d12) {
      const t = (elapsed - d01 - h1) / Math.max(0.01, d12);
      return {
        pose: interpolatePose(spec.poses[1], spec.poses[2], t),
        activePhase: t > 0.45 ? 2 : 1,
        tension: 1 - t * 0.65,
      };
    }
    return { pose: spec.poses[2], activePhase: 2, tension: 0.28 };
  }, [lockedPhase, cycleProgress, totalSec, timing, spec.poses]);

  const handleScrub = (val: number) => {
    setLockedPhase(null);
    setPlaying(false);
    setCycleProgress(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault();
      if (lockedPhase !== null) {
        setLockedPhase(null);
        setPlaying(true);
      } else {
        setPlaying((p) => !p);
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLockedPhase((prev) => ((prev ?? activePhase) + 1) % 3);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLockedPhase((prev) => ((prev ?? activePhase) + 2) % 3);
    }
  };

  const has = (part: HighlightPart) => spec.highlights.includes(part);
  const frontColor = '#56647A';
  const backColor = '#303949';
  const glowFilter = `url(#${glowId})`;

  const midNeck: Vec2 = {
    x: pose.shoulderR ? (pose.shoulder.x + pose.shoulderR.x) / 2 : pose.shoulder.x,
    y: pose.shoulder.y,
  };

  const tempoSegments = [
    { label: spec.phaseLabels[0], pct: (timing[0] / totalSec) * 100, start: 0 },
    { label: 'Hold', pct: (timing[1] / totalSec) * 100, start: timing[0] / totalSec },
    { label: spec.phaseLabels[2], pct: (timing[2] / totalSec) * 100, start: (timing[0] + timing[1]) / totalSec },
    { label: 'Reset', pct: (timing[3] / totalSec) * 100, start: (timing[0] + timing[1] + timing[2]) / totalSec },
  ];

  // Calculate normalized playhead (0..1)
  const playheadPct =
    lockedPhase === 0 ? 0 : lockedPhase === 1 ? (timing[0] + timing[1] * 0.5) / totalSec : lockedPhase === 2 ? 0.96 : cycleProgress;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#0C1015] outline-none focus:border-[#C6F135]/60 ${className}`}
    >
      {/* Header Label */}
      <div className="flex items-center justify-between border-b border-white/8 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Eye className="h-3.5 w-3.5 text-[#C6F135]" />
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-200">
            Animated Form Guide
          </span>
          <span className="rounded bg-white/8 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-zinc-400">
            {spec.rearView ? 'Rear View' : spec.view === 'front' ? 'Front View' : 'Side View'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {spec.view === 'side' && (
            <button
              onClick={() => setMirrored((m) => !m)}
              title="Flip viewing side"
              className={`rounded p-1 transition ${
                mirrored ? 'bg-[#C6F135]/20 text-[#C6F135]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="font-mono-num text-[10px] font-bold text-[#C6F135]">
            {slowMo ? '0.5× SLOW' : `${exercise.tempo} TEMPO`}
          </span>
        </div>
      </div>

      {/* Main Kinematic SVG Stage */}
      <div className={`relative w-full ${compact ? 'h-[205px]' : 'h-[238px] sm:h-[268px]'}`}>
        <svg viewBox="0 0 360 226" className="h-full w-full select-none" role="img" aria-label={`How to perform ${exercise.name}`}>
          <defs>
            <radialGradient id={`spot-${uid}`} cx="50%" cy="28%" r="60%">
              <stop offset="0%" stopColor="#C6F135" stopOpacity={0.07 + tension * 0.08} />
              <stop offset="100%" stopColor="#0C1015" stopOpacity="0" />
            </radialGradient>
            <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Studio spotlight & subtle reference grid */}
          <rect width="360" height="226" fill="#0C1015" />
          <rect width="360" height="226" fill={`url(#spot-${uid})`} />
          {[60, 120, 180, 240, 300].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="206" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          ))}
          {[52, 104, 156].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          ))}
          <line x1="16" y1="206" x2="344" y2="206" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
          <rect x="16" y="206" width="328" height="20" fill="rgba(255,255,255,0.02)" />

          <g transform={mirrored ? 'translate(360,0) scale(-1,1)' : undefined}>
            {/* Dashed motion trajectory path */}
            {spec.motionPath && (
              <path
                d={spec.motionPath}
                fill="none"
                stroke="#C6F135"
                strokeWidth="1.8"
                strokeDasharray="4 4"
                opacity="0.5"
              />
            )}

            {/* Equipment behind athlete */}
            {renderEquipment(spec.scene, pose, spec)}

            {/* ATHLETE BODY */}
            {spec.view === 'front' || spec.view === 'back' ? (
              <g>
                {/* Neck connecting head to torso */}
                <line x1={midNeck.x} y1={midNeck.y} x2={pose.head.x} y2={pose.head.y + 7} stroke={frontColor} strokeWidth="9" strokeLinecap="round" />

                {/* Sculpted Torso Trapezoid */}
                <polygon
                  points={`${pose.shoulder.x - 2},${pose.shoulder.y - 2} ${(pose.shoulderR?.x ?? pose.shoulder.x + 40) + 2},${(pose.shoulderR?.y ?? pose.shoulder.y) - 2} ${pose.hip.x + 28},${pose.hip.y + 4} ${pose.hip.x - 4},${pose.hip.y + 4}`}
                  fill={frontColor}
                  stroke="#0B0D10"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {has('chest') && !spec.rearView && (
                  <g filter={glowFilter} opacity={0.68 + tension * 0.3}>
                    <rect x={pose.shoulder.x + 4} y={pose.shoulder.y + 5} width="16" height="13" rx="5" fill="#C6F135" />
                    <rect x={(pose.shoulderR?.x ?? 202) - 20} y={pose.shoulder.y + 5} width="16" height="13" rx="5" fill="#C6F135" />
                  </g>
                )}
                {has('back') && (
                  <path
                    d={`M ${pose.shoulder.x + 4},${pose.shoulder.y + 4} L ${(pose.shoulderR?.x ?? 202) - 4},${pose.shoulder.y + 4} L ${pose.hip.x + 22},${pose.hip.y - 6} L ${pose.hip.x + 2},${pose.hip.y - 6} Z`}
                    fill="#C6F135"
                    opacity={0.55 + tension * 0.32}
                    filter={glowFilter}
                  />
                )}
                {has('abs') && !spec.rearView && (
                  <rect x={pose.hip.x + 5} y={pose.shoulder.y + 22} width="14" height={Math.max(12, pose.hip.y - pose.shoulder.y - 22)} rx="4" fill="#C6F135" opacity={0.6 + tension * 0.32} filter={glowFilter} />
                )}

                <Limb a={{ x: pose.hip.x + 2, y: pose.hip.y }} b={pose.knee} width={15} color={frontColor} highlight={has('thigh') || has('hamstring')} tension={tension} glowFilter={glowFilter} />
                <Limb a={pose.knee} b={pose.ankle} width={11} color={frontColor} highlight={has('calf')} tension={tension} glowFilter={glowFilter} />
                {pose.kneeR && pose.ankleR && (
                  <>
                    <Limb a={{ x: pose.hip.x + 22, y: pose.hip.y }} b={pose.kneeR} width={15} color={frontColor} highlight={has('thigh') || has('hamstring')} tension={tension} glowFilter={glowFilter} />
                    <Limb a={pose.kneeR} b={pose.ankleR} width={11} color={frontColor} highlight={has('calf')} tension={tension} glowFilter={glowFilter} />
                  </>
                )}
                <ellipse cx={pose.ankle.x - 2} cy={pose.ankle.y + 2} rx="7.5" ry="3.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
                {pose.ankleR && <ellipse cx={pose.ankleR.x + 2} cy={pose.ankleR.y + 2} rx="7.5" ry="3.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />}

                <Limb a={pose.shoulder} b={pose.elbow} width={11} color={frontColor} highlight={has('biceps') || has('triceps') || has('upperArm')} tension={tension} glowFilter={glowFilter} />
                <Limb a={pose.elbow} b={pose.wrist} width={8.5} color={frontColor} highlight={has('forearm')} tension={tension} glowFilter={glowFilter} />
                {pose.shoulderR && pose.elbowR && pose.wristR && (
                  <>
                    <Limb a={pose.shoulderR} b={pose.elbowR} width={11} color={frontColor} highlight={has('biceps') || has('triceps') || has('upperArm')} tension={tension} glowFilter={glowFilter} />
                    <Limb a={pose.elbowR} b={pose.wristR} width={8.5} color={frontColor} highlight={has('forearm')} tension={tension} glowFilter={glowFilter} />
                  </>
                )}

                <circle cx={pose.shoulder.x} cy={pose.shoulder.y} r="7.5" fill={has('shoulder') ? '#C6F135' : frontColor} stroke="#0B0D10" strokeWidth="1.5" filter={has('shoulder') ? glowFilter : undefined} />
                {pose.shoulderR && (
                  <circle cx={pose.shoulderR.x} cy={pose.shoulderR.y} r="7.5" fill={has('shoulder') ? '#C6F135' : frontColor} stroke="#0B0D10" strokeWidth="1.5" filter={has('shoulder') ? glowFilter : undefined} />
                )}

                <circle cx={pose.head.x} cy={pose.head.y} r="12" fill={frontColor} stroke="#0B0D10" strokeWidth="1.8" />
              </g>
            ) : (
              /* SIDE VIEW */
              <g>
                {pose.kneeR && pose.ankleR ? (
                  <>
                    <Limb a={pose.hip} b={pose.kneeR} width={14} color={backColor} />
                    <Limb a={pose.kneeR} b={pose.ankleR} width={10.5} color={backColor} />
                  </>
                ) : (
                  <>
                    <Limb a={{ x: pose.hip.x - 2, y: pose.hip.y + 1 }} b={{ x: pose.knee.x - 3, y: pose.knee.y }} width={13} color={backColor} />
                    <Limb a={{ x: pose.knee.x - 3, y: pose.knee.y }} b={{ x: pose.ankle.x - 3, y: pose.ankle.y }} width={9.5} color={backColor} />
                  </>
                )}

                {/* Neck connecting shoulder cleanly to head */}
                <line x1={pose.shoulder.x} y1={pose.shoulder.y} x2={pose.head.x} y2={pose.head.y + 4} stroke={frontColor} strokeWidth="9" strokeLinecap="round" />

                <Limb
                  a={pose.hip}
                  b={pose.shoulder}
                  width={22}
                  color={frontColor}
                  highlight={has('chest') || has('back') || has('abs') || has('torso')}
                  tension={tension}
                  glowFilter={glowFilter}
                />

                {has('glute') && (
                  <circle cx={pose.hip.x - 3} cy={pose.hip.y + 2} r={8 + tension * 2} fill="#C6F135" opacity={0.65 + tension * 0.3} filter={glowFilter} />
                )}

                <circle cx={pose.head.x} cy={pose.head.y} r="11.5" fill={frontColor} stroke="#0B0D10" strokeWidth="1.8" />

                <Limb a={pose.hip} b={pose.knee} width={15} color={frontColor} highlight={has('thigh') || has('hamstring')} tension={tension} glowFilter={glowFilter} />
                <Limb a={pose.knee} b={pose.ankle} width={11} color={frontColor} highlight={has('calf')} tension={tension} glowFilter={glowFilter} />
                {pose.toe ? (
                  <line x1={pose.ankle.x} y1={pose.ankle.y} x2={pose.toe.x} y2={pose.toe.y} stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
                ) : (
                  <g>
                    <line x1={pose.ankle.x - 3} y1={pose.ankle.y + 1} x2={pose.ankle.x + 11} y2={pose.ankle.y + 1} stroke="#1E293B" strokeWidth="7.5" strokeLinecap="round" />
                    <line x1={pose.ankle.x - 3} y1={pose.ankle.y + 3.5} x2={pose.ankle.x + 11} y2={pose.ankle.y + 3.5} stroke="#C6F135" strokeWidth="1.2" opacity="0.45" />
                  </g>
                )}

                <Limb
                  a={pose.shoulder}
                  b={pose.elbow}
                  width={10.5}
                  color={frontColor}
                  highlight={has('biceps') || has('triceps') || has('upperArm')}
                  tension={tension}
                  glowFilter={glowFilter}
                />
                <Limb a={pose.elbow} b={pose.wrist} width={8.5} color={frontColor} highlight={has('forearm')} tension={tension} glowFilter={glowFilter} />

                <circle
                  cx={pose.shoulder.x}
                  cy={pose.shoulder.y}
                  r="6.5"
                  fill={has('shoulder') ? '#C6F135' : frontColor}
                  stroke="#0B0D10"
                  strokeWidth="1.4"
                  filter={has('shoulder') ? glowFilter : undefined}
                />
                <circle cx={pose.elbow.x} cy={pose.elbow.y} r="2.2" fill="#0B0D10" opacity="0.55" />
                <circle cx={pose.knee.x} cy={pose.knee.y} r="2.5" fill="#0B0D10" opacity="0.5" />
              </g>
            )}

            {/* Prop rendered on top */}
            {renderProp(spec.prop, pose, spec.view)}

            {/* Live animated pulse beacon at primary moving joint/prop */}
            <circle
              cx={(pose.prop ?? pose.wrist).x}
              cy={(pose.prop ?? pose.wrist).y}
              r={3.5 + tension * 2.5}
              fill="#C6F135"
              opacity={0.28}
            />
          </g>

          {/* Angle hint drawn upright (never mirrored) */}
          {spec.angleHint && (
            <g>
              <rect
                x={(mirrored ? 360 - spec.angleHint.x : spec.angleHint.x) - 14}
                y={spec.angleHint.y - 10}
                width="28"
                height="16"
                rx="4"
                fill="#18202B"
                stroke="#C6F135"
                strokeWidth="0.8"
                opacity="0.9"
              />
              <text
                x={mirrored ? 360 - spec.angleHint.x : spec.angleHint.x}
                y={spec.angleHint.y + 1.5}
                textAnchor="middle"
                fill="#C6F135"
                fontSize="9"
                fontWeight="700"
              >
                {spec.angleHint.text}
              </text>
            </g>
          )}
        </svg>

        {/* Live Phase Badge overlay in top-right */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full border border-[#C6F135]/35 bg-[#0C1015]/88 px-2.5 py-1 backdrop-blur">
          <span className={`h-1.5 w-1.5 rounded-full bg-[#C6F135] ${playing && lockedPhase === null ? 'animate-pulse' : ''}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6F135]">
            {activePhase + 1}. {spec.phaseLabels[activePhase]}
          </span>
        </div>

        {/* Interactive Frame Scrubber Strip flush on bottom edge of stage */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C1015] to-transparent px-3 pt-2 pb-1.5">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            {tempoSegments.map((seg, idx) => (
              <div
                key={idx}
                className="absolute top-0 bottom-0 border-r border-[#0C1015]"
                style={{ left: `${seg.start * 100}%`, width: `${seg.pct}%` }}
              />
            ))}
            <div
              className="absolute top-0 bottom-0 left-0 rounded-full bg-[#C6F135]"
              style={{ width: `${Math.min(100, Math.max(0, playheadPct * 100))}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.005}
            value={playheadPct}
            onChange={(e) => handleScrub(Number(e.target.value))}
            aria-label="Scrub through exercise motion"
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
        </div>
      </div>

      {/* Live Phase Cue Strip */}
      <div className="border-t border-white/8 bg-[#12171E] px-3.5 py-2.5">
        <p className="text-xs leading-snug text-zinc-200">
          <span className="mr-1.5 font-bold text-[#C6F135]">Step {activePhase + 1}:</span>
          {spec.phaseCues[activePhase]}
        </p>
      </div>

      {/* Playback & Keyframe Step Scrubber */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-[#0C1015] px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              if (lockedPhase !== null) {
                setLockedPhase(null);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#C6F135] px-2.5 text-[11px] font-extrabold text-[#0B0D10] transition hover:bg-[#d3f759] active:scale-95"
          >
            {playing && lockedPhase === null ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" /> Play
              </>
            )}
          </button>
          <button
            onClick={() => setSlowMo((s) => !s)}
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[10px] font-bold transition ${
              slowMo
                ? 'border border-sky-500/35 bg-sky-500/20 text-sky-400'
                : 'bg-white/6 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Toggle slow motion (0.5× speed)"
          >
            <Gauge className="h-3 w-3" /> 0.5×
          </button>
        </div>

        {/* 3 Step Keyframe Buttons */}
        <div className="flex flex-1 flex-wrap justify-end gap-1">
          {spec.phaseLabels.map((lbl, idx) => {
            const isSelected = lockedPhase === idx || (lockedPhase === null && activePhase === idx);
            return (
              <button
                key={idx}
                onClick={() => setLockedPhase((prev) => (prev === idx ? null : idx))}
                className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold transition active:scale-95 ${
                  isSelected
                    ? 'border-[#C6F135]/45 bg-[#C6F135]/18 text-[#C6F135]'
                    : 'border-transparent bg-white/5 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {idx + 1}. {lbl}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
