import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Minus, Plus, Scale } from 'lucide-react';
import { calculatePlatesPerSide, KG_TO_LBS } from '../utils/calculations';

interface PlateCalculatorProps {
  initialWeight?: number;
  unit: 'kg' | 'lbs';
  barWeightKg: number;
  onClose?: () => void;
  embedded?: boolean;
}

export const PlateCalculator: React.FC<PlateCalculatorProps> = ({
  initialWeight,
  unit,
  barWeightKg,
  onClose,
  embedded = false,
}) => {
  const defaultBar = unit === 'kg' ? Math.round(barWeightKg) : 45;
  const [barWeight, setBarWeight] = useState(defaultBar);
  const [targetWeight, setTargetWeight] = useState(
    initialWeight && initialWeight > defaultBar
      ? Math.round(initialWeight * 2) / 2
      : unit === 'kg'
      ? 100
      : 225
  );
  const prevUnitRef = useRef(unit);

  // Keep bar & target weights converted when user switches kg <-> lbs
  useEffect(() => {
    if (prevUnitRef.current === unit) return;
    const toLbs = unit === 'lbs';
    prevUnitRef.current = unit;
    setBarWeight(toLbs ? 45 : Math.round(barWeightKg));
    setTargetWeight((w) => {
      const converted = toLbs ? w * KG_TO_LBS : w / KG_TO_LBS;
      const step = toLbs ? 5 : 2.5;
      return Math.max(toLbs ? 45 : Math.round(barWeightKg), Math.round(converted / step) * step);
    });
  }, [unit, barWeightKg]);

  const { plates, remainder } = useMemo(
    () => calculatePlatesPerSide(targetWeight, barWeight, unit),
    [targetWeight, barWeight, unit]
  );

  const groupedSummary = useMemo(() => {
    const counts = new Map<number, number>();
    plates.forEach((p) => counts.set(p.weight, (counts.get(p.weight) ?? 0) + 1));
    return [...counts.entries()];
  }, [plates]);

  const step = unit === 'kg' ? 2.5 : 5;
  const barOptions = unit === 'kg' ? [20, 15, 10] : [45, 35, 25];

  React.useEffect(() => {
    if (embedded || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [embedded, onClose]);

  const content = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C6F135]/15 text-[#C6F135]">
            <Scale className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
              Plate Calculator
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Visual Olympic barbell loading per side</p>
          </div>
        </div>
        {onClose && !embedded && (
          <button
            onClick={onClose}
            aria-label="Close plate calculator"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface-elevated rounded-xl p-3.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Target Total Weight ({unit})
          </label>
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={() => setTargetWeight((w) => Math.max(barWeight, w - step))}
              aria-label={`Decrease target weight by ${step}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[#C6F135]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              inputMode="decimal"
              step={step}
              min={barWeight}
              value={targetWeight}
              aria-label={`Target total weight in ${unit}`}
              onChange={(e) => setTargetWeight(Math.max(0, Number(e.target.value)))}
              className="font-mono-num h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center text-xl font-bold text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
            />
            <button
              onClick={() => setTargetWeight((w) => w + step)}
              aria-label={`Increase target weight by ${step}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[#C6F135]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(unit === 'kg' ? [60, 80, 100, 120, 140] : [135, 185, 225, 275, 315]).map((preset) => (
              <button
                key={preset}
                onClick={() => setTargetWeight(preset)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold font-mono-num transition ${
                  targetWeight === preset
                    ? 'bg-[#C6F135] text-[#0B0D10]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="surface-elevated rounded-xl p-3.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Barbell Weight ({unit})
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {barOptions.map((opt) => (
              <button
                key={opt}
                onClick={() => setBarWeight(opt)}
                className={`h-10 rounded-lg font-mono-num text-sm font-semibold transition ${
                  barWeight === opt
                    ? 'bg-[#C6F135] text-[#0B0D10]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt} {unit}
              </button>
            ))}
          </div>
          <div className="mt-3 text-xs text-[var(--text-secondary)]">
            Load per side:{' '}
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {Math.max(0, (targetWeight - barWeight) / 2)} {unit}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Barbell Sleeve — scrolls cleanly on narrow screens with heavy stacks */}
      <div className="surface-elevated relative flex min-h-[168px] flex-col items-center justify-center overflow-hidden rounded-2xl px-2 py-5 sm:px-4 sm:py-6">
        <div className="no-scrollbar w-full overflow-x-auto pb-1">
          <div className="mx-auto flex w-max min-w-full max-w-md items-center justify-center px-2">
            {/* Left sleeve */}
            <div className="flex h-32 flex-1 items-center justify-end gap-0.5 pr-1 sm:h-36">
              <div className="h-3 w-6 shrink-0 rounded-l bg-gradient-to-b from-zinc-400 via-zinc-200 to-zinc-500 opacity-75 sm:h-3.5 sm:w-9" />
              {[...plates].reverse().map((p, idx) => (
                <div
                  key={`L-${idx}`}
                  className="flex shrink-0 items-center justify-center rounded-[3px] shadow-md transition-all"
                  style={{
                    backgroundColor: p.color,
                    height: `${Math.round(p.heightPct * 1.15)}px`,
                    width: `${Math.max(15, p.widthPx + 2)}px`,
                    color: p.labelColor,
                  }}
                >
                  <span className="font-mono-num -rotate-90 whitespace-nowrap text-[8px] font-bold sm:text-[9px]">
                    {p.weight}
                  </span>
                </div>
              ))}
              {/* Collar */}
              <div className="h-8 w-2 shrink-0 rounded-sm bg-zinc-400 shadow sm:h-9 sm:w-2.5" />
            </div>

            {/* Center Bar Knurling */}
            <div className="h-3 w-10 shrink-0 bg-gradient-to-b from-zinc-300 via-zinc-500 to-zinc-400 shadow-inner sm:h-3.5 sm:w-24" />

            {/* Right sleeve */}
            <div className="flex h-32 flex-1 items-center justify-start gap-0.5 pl-1 sm:h-36">
              {/* Collar */}
              <div className="h-8 w-2 shrink-0 rounded-sm bg-zinc-400 shadow sm:h-9 sm:w-2.5" />
              {plates.map((p, idx) => (
                <div
                  key={`R-${idx}`}
                  className="flex shrink-0 items-center justify-center rounded-[3px] shadow-md transition-all"
                  style={{
                    backgroundColor: p.color,
                    height: `${Math.round(p.heightPct * 1.15)}px`,
                    width: `${Math.max(15, p.widthPx + 2)}px`,
                    color: p.labelColor,
                  }}
                >
                  <span className="font-mono-num -rotate-90 whitespace-nowrap text-[8px] font-bold sm:text-[9px]">
                    {p.weight}
                  </span>
                </div>
              ))}
              <div className="h-3 w-6 shrink-0 rounded-r bg-gradient-to-b from-zinc-400 via-zinc-200 to-zinc-500 opacity-75 sm:h-3.5 sm:w-9" />
            </div>
          </div>
        </div>

        {/* Summary chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {groupedSummary.length === 0 ? (
            <span className="text-xs text-[var(--text-muted)]">Empty barbell ({barWeight} {unit})</span>
          ) : (
            groupedSummary.map(([w, count]) => (
              <span
                key={w}
                className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 font-mono-num text-xs font-semibold text-[var(--text-primary)]"
              >
                {count}× {w} {unit} <span className="text-[var(--text-muted)]">/ side</span>
              </span>
            ))
          )}
          {remainder > 0.05 && (
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-400">
              +{remainder} {unit}/side unaccounted
            </span>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Plate calculator"
        className="surface-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl p-4 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </div>
  );
};
