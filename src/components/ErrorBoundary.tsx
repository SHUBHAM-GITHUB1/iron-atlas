import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('iron_atlas_state_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
        <div className="surface-card w-full max-w-md space-y-4 rounded-3xl p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide">
            Something Went Wrong
          </h1>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {this.state.message}
          </p>
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              onClick={this.handleReload}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C6F135] px-4 text-xs font-extrabold uppercase text-[#0B0D10]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reload App
            </button>
            <button
              onClick={this.handleResetAndReload}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 text-xs font-bold text-rose-400"
            >
              Reset Local Data
            </button>
          </div>
        </div>
      </div>
    );
  }
}
