import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Play,
  Dumbbell,
  Calculator,
  LayoutDashboard,
  ClipboardList,
  LineChart,
  Settings,
  X,
  ArrowRight,
} from 'lucide-react';
import type { AppView, Exercise, WorkoutDay, WorkoutPlan } from '../types';
import { MUSCLE_MAP } from '../data/muscles';

interface CommandPaletteProps {
  open: boolean;
  exercises: Exercise[];
  activePlan: WorkoutPlan;
  onClose: () => void;
  onSelectExercise: (ex: Exercise) => void;
  onStartDay: (day: WorkoutDay) => void;
  onNavigate: (view: AppView, progressTab?: 'strength' | 'body' | 'history' | 'tools') => void;
  onOpenSettings: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  exercises,
  activePlan,
  onClose,
  onSelectExercise,
  onStartDay,
  onNavigate,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const actions: Array<{
      id: string;
      group: string;
      title: string;
      subtitle: string;
      icon: React.ReactNode;
      run: () => void;
    }> = [];

    // Start workout days
    activePlan.days.forEach((d) => {
      actions.push({
        id: `start-${d.id}`,
        group: 'Start Workout',
        title: `Start ${d.name}`,
        subtitle: `${d.subtitle} · ${d.exercises.length} exercises`,
        icon: <Play className="h-4 w-4 fill-current text-[#C6F135]" />,
        run: () => {
          onStartDay(d);
          onClose();
        },
      });
    });

    // Quick Navigation & Tools
    const navList = [
      { id: 'n-today', title: 'Today Dashboard', sub: 'Weekly split & recovery map', icon: <LayoutDashboard className="h-4 w-4" />, run: () => onNavigate('dashboard') },
      { id: 'n-plans', title: 'Plans & Split Builder', sub: 'Edit active split or browse 5 templates', icon: <ClipboardList className="h-4 w-4" />, run: () => onNavigate('plans') },
      { id: 'n-lib', title: 'Exercise Library', sub: `Browse ${exercises.length} exercises with animated demos`, icon: <Dumbbell className="h-4 w-4" />, run: () => onNavigate('exercises') },
      { id: 'n-prog', title: 'Progress & Charts', sub: 'Strength curves, radar & history heatmap', icon: <LineChart className="h-4 w-4" />, run: () => onNavigate('progress', 'strength') },
      { id: 'n-tools', title: 'Plate Calculator, 1RM & Macros', sub: 'Barbell plates, load table & calories', icon: <Calculator className="h-4 w-4 text-amber-400" />, run: () => onNavigate('progress', 'tools') },
      { id: 'n-set', title: 'Settings & Backup', sub: 'KG/LBS, theme, sound & export JSON', icon: <Settings className="h-4 w-4" />, run: () => onOpenSettings() },
    ];
    navList.forEach((n) => {
      actions.push({
        id: n.id,
        group: 'Navigate',
        title: n.title,
        subtitle: n.sub,
        icon: n.icon,
        run: () => {
          n.run();
          onClose();
        },
      });
    });

    // Exercises
    exercises.forEach((ex) => {
      actions.push({
        id: `ex-${ex.id}`,
        group: 'Animated Form Guides',
        title: ex.name,
        subtitle: `${ex.equipment} · ${ex.primaryMuscles.map((m) => MUSCLE_MAP[m].label).join(', ')}`,
        icon: <Dumbbell className="h-4 w-4 text-[#C6F135]" />,
        run: () => {
          onSelectExercise(ex);
          onClose();
        },
      });
    });

    const filtered = q
      ? actions.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.subtitle.toLowerCase().includes(q) ||
            a.group.toLowerCase().includes(q)
        )
      : actions.slice(0, 14);

    return filtered.slice(0, 20);
  }, [query, exercises, activePlan, onStartDay, onNavigate, onOpenSettings, onSelectExercise, onClose]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor((c) => Math.min(items.length - 1, c + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      } else if (e.key === 'Enter' && items[cursor]) {
        e.preventDefault();
        items[cursor].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, cursor, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[65] flex items-start justify-center bg-black/70 px-3 pt-[8vh] backdrop-blur-sm sm:px-4 sm:pt-[12vh]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick jump command palette"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="surface-card w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-[#C6F135]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any exercise demo, start a workout, or open a tool..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
              <button
                onClick={onClose}
                aria-label="Close quick search"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[58dvh] overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  No matching exercises or commands found.
                </p>
              ) : (
                items.map((item, idx) => {
                  const showHeader = idx === 0 || items[idx - 1].group !== item.group;
                  const active = idx === cursor;
                  return (
                    <React.Fragment key={item.id}>
                      {showHeader && (
                        <p className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                          {item.group}
                        </p>
                      )}
                      <button
                        onMouseEnter={() => setCursor(idx)}
                        onClick={item.run}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                          active
                            ? 'bg-[#C6F135]/14 text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              active ? 'bg-[#C6F135]/20 text-[#C6F135]' : 'bg-[var(--bg-elevated)]'
                            }`}
                          >
                            {item.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        {active && <ArrowRight className="h-4 w-4 shrink-0 text-[#C6F135]" />}
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-2 text-[10px] text-[var(--text-muted)]">
              <span>↑↓ Navigate · Enter Open · Esc Close</span>
              <span className="font-mono-num">Ctrl+K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
