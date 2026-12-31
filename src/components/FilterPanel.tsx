import { Check, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CompanyStatus,
  FacetCounts,
  IndianState,
  SearchFilters,
  STATES,
  STATUSES,
} from '../lib/types';
import { StateTileMap } from './StateTileMap';

interface FilterPanelProps {
  filters: SearchFilters;
  facetCounts: FacetCounts;
  theme: 'dark' | 'light';
  onToggleState: (state: IndianState) => void;
  onToggleStatus: (status: CompanyStatus) => void;
  onClearAll: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function FilterContent({
  filters,
  facetCounts,
  theme,
  onToggleState,
  onToggleStatus,
  onClearAll,
}: Omit<FilterPanelProps, 'mobileOpen' | 'onCloseMobile'>) {
  const activeCount = filters.states.length + filters.statuses.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-[var(--accent-bright)]"
            aria-hidden="true"
          />
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-on-desk)]">
            Filters
          </h2>
          {activeCount > 0 && (
            <span className="font-mono-code rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-[var(--accent-bright)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Clear all
          </button>
        )}
      </div>

      {/* State Tile Map */}
      <section aria-labelledby="map-filter-heading">
        <h3
          id="map-filter-heading"
          className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-desk-muted)]"
        >
          State map
        </h3>
        <StateTileMap
          counts={facetCounts.states}
          selectedStates={filters.states}
          onToggleState={onToggleState}
          theme={theme}
        />
      </section>

      {/* Status multi-select */}
      <section aria-labelledby="status-filter-heading">
        <h3
          id="status-filter-heading"
          className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-desk-muted)]"
        >
          Status
        </h3>
        <ul className="space-y-1">
          {STATUSES.map((status) => {
            const selected = filters.statuses.includes(status);
            const count = facetCounts.statuses[status] ?? 0;

            return (
              <li key={status}>
                <button
                  type="button"
                  onClick={() => onToggleStatus(status)}
                  aria-pressed={selected}
                  className={`flex min-h-10 w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:min-h-9 ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft-desk)] text-[var(--ink-on-desk)]'
                      : 'border-transparent text-[var(--ink-on-desk-muted)] hover:bg-[var(--bg-desk-panel-hover)] hover:text-[var(--ink-on-desk)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-desk-strong)]'
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className={count === 0 && !selected ? 'opacity-60' : ''}>
                      {status}
                    </span>
                  </span>
                  <span className="font-mono-code text-[11px] text-[var(--ink-on-desk-faint)]">
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* State multi-select */}
      <section aria-labelledby="state-filter-heading">
        <h3
          id="state-filter-heading"
          className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-desk-muted)]"
        >
          State
        </h3>
        <ul className="space-y-1">
          {STATES.map((state) => {
            const selected = filters.states.includes(state);
            const count = facetCounts.states[state] ?? 0;

            return (
              <li key={state}>
                <button
                  type="button"
                  onClick={() => onToggleState(state)}
                  aria-pressed={selected}
                  className={`flex min-h-10 w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:min-h-9 ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft-desk)] text-[var(--ink-on-desk)]'
                      : 'border-transparent text-[var(--ink-on-desk-muted)] hover:bg-[var(--bg-desk-panel-hover)] hover:text-[var(--ink-on-desk)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-desk-strong)]'
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className={count === 0 && !selected ? 'opacity-60' : ''}>
                      {state}
                    </span>
                  </span>
                  <span className="font-mono-code text-[11px] text-[var(--ink-on-desk-faint)]">
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function FilterPanel(props: FilterPanelProps) {
  const { mobileOpen, onCloseMobile, ...rest } = props;

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="hidden w-[276px] shrink-0 lg:block"
        aria-label="Search filters"
      >
        <div className="thin-scroll sticky top-[5.25rem] max-h-[calc(100dvh-6.25rem)] overflow-y-auto rounded-2xl border border-[var(--border-desk)] bg-[var(--bg-desk-panel)] p-4">
          <FilterContent {...rest} />
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="thin-scroll relative flex h-full w-[min(92vw,320px)] flex-col overflow-y-auto border-r border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border-desk)] pb-3">
                <span className="font-serif-display text-lg font-semibold text-[var(--ink-on-desk)]">
                  Refine index
                </span>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close filters"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-desk)] text-[var(--ink-on-desk)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <FilterContent {...rest} />
              <div className="sticky bottom-0 mt-6 border-t border-[var(--border-desk)] bg-[var(--bg-desk-panel)] pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="min-h-11 w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Show results
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
