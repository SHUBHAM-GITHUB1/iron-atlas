import React, { useRef, useState } from 'react';
import {
  X,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Download,
  Upload,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { UserPreferences } from '../types';

interface SettingsDrawerProps {
  open: boolean;
  preferences: UserPreferences;
  onUpdate: (patch: Partial<UserPreferences>) => void;
  onClose: () => void;
  onExport: () => void;
  onImport: (jsonText: string) => boolean;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  preferences,
  onUpdate,
  onClose,
  onExport,
  onImport,
  onLoadSampleData,
  onClearAllData,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImport(String(reader.result || ''));
      setStatusMsg(ok ? 'Backup restored successfully.' : 'Invalid backup JSON file.');
      setTimeout(() => setStatusMsg(null), 3000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="surface-card flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-[var(--border-subtle)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
              Settings
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Units, theme, rest timer & backup</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 flex-1">
          {/* Athlete Name */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Display Name
            </label>
            <input
              type="text"
              value={preferences.userName}
              onChange={(e) => onUpdate({ userName: e.target.value })}
              className="mt-2 h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[#C6F135]"
              placeholder="Athlete"
            />
          </div>

          {/* Units */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Weight Unit
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['kg', 'lbs'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => onUpdate({ unit: u })}
                  className={`h-10 rounded-xl text-sm font-bold uppercase transition ${
                    preferences.unit === u
                      ? 'bg-[#C6F135] text-[#0B0D10]'
                      : 'surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {u === 'kg' ? 'Kilograms (kg)' : 'Pounds (lbs)'}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Appearance
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpdate({ theme: 'dark' })}
                className={`flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                  preferences.theme === 'dark'
                    ? 'bg-[#C6F135] text-[#0B0D10]'
                    : 'surface-elevated text-[var(--text-secondary)]'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
              <button
                onClick={() => onUpdate({ theme: 'light' })}
                className={`flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                  preferences.theme === 'light'
                    ? 'bg-[#5b8a00] text-white'
                    : 'surface-elevated text-[var(--text-secondary)]'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
            </div>
          </div>

          {/* Goal */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Physique Phase
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: 'lean_bulk', label: 'Bulk' },
                { id: 'maintain', label: 'Recomp' },
                { id: 'cut', label: 'Cut' },
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => onUpdate({ goal: g.id as UserPreferences['goal'] })}
                  className={`h-9 rounded-xl text-xs font-bold transition ${
                    preferences.goal === g.id
                      ? 'bg-[#C6F135] text-[#0B0D10]'
                      : 'surface-elevated text-[var(--text-secondary)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rest Timer & Sound */}
          <div className="surface-elevated rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--text-primary)]">Timer Chime Sound</span>
              <button
                onClick={() => onUpdate({ soundEnabled: !preferences.soundEnabled })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  preferences.soundEnabled
                    ? 'bg-[#C6F135]/15 text-[#C6F135]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {preferences.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {preferences.soundEnabled ? 'On' : 'Muted'}
              </button>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Default Rest Timer</span>
                <span className="font-mono-num font-bold text-[var(--text-primary)]">
                  {preferences.defaultRestSeconds}s
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={240}
                step={15}
                value={preferences.defaultRestSeconds}
                onChange={(e) => onUpdate({ defaultRestSeconds: Number(e.target.value) })}
                className="mt-2 w-full accent-[#C6F135]"
              />
            </div>
          </div>

          {/* Backup & Data */}
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Local Data & Backup
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onExport}
                className="surface-elevated flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#C6F135]"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="surface-elevated flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#C6F135]"
              >
                <Upload className="h-3.5 w-3.5" /> Import JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleFile} />
            </div>
            <button
              onClick={() => {
                onLoadSampleData();
                setStatusMsg('Loaded 6-week sample training data.');
                setTimeout(() => setStatusMsg(null), 3000);
              }}
              className="surface-elevated flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reload Sample 6-Week History
            </button>
            {!confirmClear ? (
              <button
                onClick={() => setConfirmClear(true)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" /> Start Fresh (Clear History)
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onClearAllData();
                    setConfirmClear(false);
                    setStatusMsg('History cleared. Ready for Day 1!');
                    setTimeout(() => setStatusMsg(null), 3000);
                  }}
                  className="h-10 flex-1 rounded-xl bg-rose-500 text-xs font-bold text-white"
                >
                  Confirm Clear
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="surface-elevated h-10 flex-1 rounded-xl text-xs font-semibold text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            )}
            {statusMsg && (
              <p className="rounded-lg bg-[#C6F135]/15 px-3 py-2 text-center text-xs font-medium text-[#C6F135]">
                {statusMsg}
              </p>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[var(--text-muted)]">
          All workout data is saved privately in your browser&apos;s localStorage.
        </p>
      </div>
    </div>
  );
};
