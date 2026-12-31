import { Columns3, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Company } from '../lib/types';

interface CompareTrayProps {
  pinned: Company[];
  onUnpin: (cin: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareTray({
  pinned,
  onUnpin,
  onClear,
  onOpenCompare,
}: CompareTrayProps) {
  return (
    <AnimatePresence>
      {pinned.length > 0 && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-desk-strong)] bg-[var(--bg-desk-elevated)]/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-md sm:px-6"
          role="region"
          aria-label="Compare tray"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-desk-muted)]">
                Pinned ({pinned.length}/3)
              </span>
              {pinned.map((company) => (
                <div
                  key={company.company_number}
                  className="inline-flex max-w-[200px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-paper-strong)] bg-[var(--bg-paper)] px-2.5 py-1 text-xs font-medium text-[var(--ink-on-paper)]"
                >
                  <span className="truncate">{company.name}</span>
                  <button
                    type="button"
                    onClick={() => onUnpin(company.company_number)}
                    aria-label={`Remove ${company.name} from compare tray`}
                    className="rounded p-0.5 text-[var(--ink-on-paper-muted)] hover:bg-[var(--bg-paper-alt)] hover:text-[var(--ink-on-paper)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-on-paper)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear compare tray"
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--border-desk-strong)] px-2.5 text-xs font-medium text-[var(--ink-on-desk-muted)] transition-colors hover:bg-[var(--bg-desk-panel-hover)] hover:text-[var(--ink-on-desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Clear</span>
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Columns3 className="h-4 w-4" aria-hidden="true" />
                <span>Compare ({pinned.length})</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
