import { Pin, PinOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  decodeCIN,
  formatDate,
  formatExactINR,
  formatIndianCapital,
} from '../lib/format';
import { Company } from '../lib/types';
import { StatusStamp } from './StatusStamp';

interface CompareModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  companies: Company[];
  pinnedCins: string[];
  canPinMore: boolean;
  onClose: () => void;
  onOpenCompany: (company: Company) => void;
  onTogglePin: (company: Company) => void;
}

interface CompareRowDef {
  key: string;
  label: string;
  getRawValue: (c: Company) => string;
  renderValue: (c: Company) => React.ReactNode;
}

const COMPARE_ROWS: CompareRowDef[] = [
  {
    key: 'name',
    label: 'Registered name',
    getRawValue: (c) => c.name,
    renderValue: (c) => (
      <span className="font-serif-display font-semibold text-[var(--ink-on-paper)]">
        {c.name}
      </span>
    ),
  },
  {
    key: 'old_name',
    label: 'Old name',
    getRawValue: (c) => c.old_name || '—',
    renderValue: (c) =>
      c.old_name ? (
        <span>{c.old_name}</span>
      ) : (
        <span className="text-[var(--ink-on-paper-faint)]">None recorded</span>
      ),
  },
  {
    key: 'company_number',
    label: 'Company number',
    getRawValue: (c) => c.company_number,
    renderValue: (c) => (
      <span className="font-mono-code text-xs font-medium">{c.company_number}</span>
    ),
  },
  {
    key: 'entity_type',
    label: 'Entity type',
    getRawValue: (c) => decodeCIN(c.company_number).entityTypeCode,
    renderValue: (c) => {
      const d = decodeCIN(c.company_number);
      return (
        <span>
          <span className="font-mono-code font-semibold">{d.entityTypeCode}</span>{' '}
          <span className="text-xs text-[var(--ink-on-paper-muted)]">
            ({d.entityTypeLabel})
          </span>
        </span>
      );
    },
  },
  {
    key: 'state',
    label: 'State',
    getRawValue: (c) => c.state,
    renderValue: (c) => <span className="font-medium">{c.state}</span>,
  },
  {
    key: 'incorporated',
    label: 'Incorporated',
    getRawValue: (c) => c.incorporated,
    renderValue: (c) => (
      <span>
        {formatDate(c.incorporated)}{' '}
        <span className="font-mono-code block text-[11px] text-[var(--ink-on-paper-faint)]">
          {c.incorporated}
        </span>
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    getRawValue: (c) => c.status,
    renderValue: (c) => <StatusStamp status={c.status} />,
  },
  {
    key: 'capital',
    label: 'Paid-up capital',
    getRawValue: (c) => String(c.paid_up_capital_inr),
    renderValue: (c) => (
      <span>
        <span className="font-semibold">
          {formatIndianCapital(c.paid_up_capital_inr, { verbose: true })}
        </span>
        <span className="font-mono-code block text-[11px] text-[var(--ink-on-paper-faint)]">
          {formatExactINR(c.paid_up_capital_inr)}
        </span>
      </span>
    ),
  },
];

export function CompareModal({
  open,
  title,
  subtitle,
  companies,
  pinnedCins,
  canPinMore,
  onClose,
  onOpenCompany,
  onTogglePin,
}: CompareModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)] px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id="compare-modal-title"
                  className="font-serif-display text-xl font-semibold text-[var(--ink-on-paper)] sm:text-2xl"
                >
                  {title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-on-paper-muted)] sm:text-sm">
                  {subtitle ??
                    'Side-by-side comparison. Rows that differ between companies are highlighted.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-paper-strong)] bg-[var(--bg-paper)] text-[var(--ink-on-paper)] hover:bg-[var(--bg-paper-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Diff legend */}
            <div className="flex items-center gap-2 border-b border-[var(--border-paper)] bg-[var(--bg-paper)] px-4 py-2 text-[11px] text-[var(--ink-on-paper-muted)] sm:px-6">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--mark-bg)] ring-1 ring-[var(--accent-on-paper)]/40"
                aria-hidden="true"
              />
              <span>Shaded rows mark fields that differ across these companies.</span>
            </div>

            {/* Scrollable comparison table */}
            <div className="thin-scroll overflow-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)]/60">
                    <th className="sticky left-0 z-10 w-36 bg-[var(--bg-paper-alt)] px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-on-paper-muted)] sm:w-40 sm:px-4">
                      Field
                    </th>
                    {companies.map((company) => {
                      const isPinned = pinnedCins.includes(company.company_number);
                      return (
                        <th
                          key={company.company_number}
                          className="min-w-[190px] px-3 py-3 align-top sm:px-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(company)}
                              className="text-left text-xs font-semibold text-[var(--accent-on-paper)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
                            >
                              Open dossier
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePin(company)}
                              disabled={!isPinned && !canPinMore}
                              aria-label={
                                isPinned
                                  ? `Unpin ${company.name}`
                                  : `Pin ${company.name} to compare`
                              }
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-paper-strong)] bg-[var(--bg-paper)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-on-paper-muted)] hover:border-[var(--accent-on-paper)] hover:text-[var(--accent-on-paper)] disabled:opacity-40"
                            >
                              {isPinned ? (
                                <>
                                  <PinOff className="h-3 w-3" aria-hidden="true" />
                                  <span>Unpin</span>
                                </>
                              ) : (
                                <>
                                  <Pin className="h-3 w-3" aria-hidden="true" />
                                  <span>Pin</span>
                                </>
                              )}
                            </button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row) => {
                    const values = companies.map((c) => row.getRawValue(c));
                    const differs = companies.length > 1 && new Set(values).size > 1;

                    return (
                      <tr
                        key={row.key}
                        className={`border-b border-[var(--border-paper)] ${
                          differs ? 'bg-[var(--mark-bg)]/45' : ''
                        }`}
                      >
                        <th
                          scope="row"
                          className={`sticky left-0 z-10 px-3 py-3 align-top text-xs font-semibold sm:px-4 ${
                            differs
                              ? 'bg-[var(--bg-diff-sticky)] text-[var(--ink-on-paper)]'
                              : 'bg-[var(--bg-paper)] text-[var(--ink-on-paper-muted)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            {row.label}
                            {differs && (
                              <span
                                className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-on-paper)]"
                                title="Values differ"
                                aria-label="differs"
                              />
                            )}
                          </span>
                        </th>
                        {companies.map((company) => (
                          <td
                            key={company.company_number}
                            className="px-3 py-3 align-top text-[13px] text-[var(--ink-on-paper)] sm:px-4"
                          >
                            {row.renderValue(company)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
