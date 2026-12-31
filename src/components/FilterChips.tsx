import { X } from 'lucide-react';
import { CompanyStatus, IndianState, SearchFilters } from '../lib/types';

interface FilterChipsProps {
  filters: SearchFilters;
  onRemoveState: (state: IndianState) => void;
  onRemoveStatus: (status: CompanyStatus) => void;
  onClearAll: () => void;
}

export function FilterChips({
  filters,
  onRemoveState,
  onRemoveStatus,
  onClearAll,
}: FilterChipsProps) {
  const total = filters.states.length + filters.statuses.length;
  if (total === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="region"
      aria-label="Active filters"
    >
      {filters.states.map((state) => (
        <button
          key={`state-${state}`}
          type="button"
          onClick={() => onRemoveState(state)}
          aria-label={`Remove state filter ${state}`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-3 py-1 text-xs font-medium text-[var(--ink-on-desk)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span className="text-[var(--ink-on-desk-faint)]">State:</span>
          <span>{state}</span>
          <X className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        </button>
      ))}

      {filters.statuses.map((status) => (
        <button
          key={`status-${status}`}
          type="button"
          onClick={() => onRemoveStatus(status)}
          aria-label={`Remove status filter ${status}`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-3 py-1 text-xs font-medium text-[var(--ink-on-desk)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span className="text-[var(--ink-on-desk-faint)]">Status:</span>
          <span>{status}</span>
          <X className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        </button>
      ))}

      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex min-h-8 items-center rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--accent-bright)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        Clear all
      </button>
    </div>
  );
}
