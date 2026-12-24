import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Trophy, Info } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'accent' | 'pr' | 'info';
}

interface ToastStackProps {
  toasts: ToastItem[];
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts }) => {
  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[70] flex flex-col items-end gap-2 sm:right-6 sm:bottom-6">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const isPR = t.tone === 'pr';
          const isInfo = t.tone === 'info';
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              className={`pointer-events-auto flex max-w-[92vw] items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-md ${
                isPR
                  ? 'border-amber-400/50 bg-[#18150c]/95 text-amber-300 shadow-amber-500/20'
                  : isInfo
                  ? 'border-sky-400/35 bg-[var(--bg-surface)]/95 text-sky-400'
                  : 'border-[#C6F135]/40 bg-[var(--bg-surface)]/95 text-[var(--text-primary)]'
              }`}
            >
              {isPR ? (
                <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
              ) : isInfo ? (
                <Info className="h-4 w-4 shrink-0 text-sky-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C6F135]" />
              )}
              <span>{t.message}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
