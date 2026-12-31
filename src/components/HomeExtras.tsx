import { Clock, Compass, Trash2 } from 'lucide-react';
import { Company } from '../lib/types';

interface HomeExtrasProps {
  onPickQuery: (query: string) => void;
  recentCompanies: Company[];
  onOpenCompany: (company: Company) => void;
  onClearRecent: () => void;
  onBrowseAll: () => void;
}

const TRICKY_SEARCHES: Array<{ query: string; note: string }> = [
  { query: 'Blupeak Infra', note: 'missing letter' },
  { query: 'Everline Foods Pvt Ltd', note: 'old-name match' },
  { query: 'u16488tg1997ptc100685', note: 'lowercase CIN' },
  { query: 'U16488TG1997PTC100658', note: 'swapped digits' },
  { query: 'Infra Bluepeak', note: 'words reordered' },
  { query: 'qzxvbn', note: 'no-results state' },
];

export function HomeExtras({
  onPickQuery,
  recentCompanies,
  onOpenCompany,
  onClearRecent,
  onBrowseAll,
}: HomeExtrasProps) {
  return (
    <div className="mx-auto mt-8 w-full max-w-2xl space-y-7">
      {/* Try a tricky search */}
      <section aria-labelledby="tricky-searches-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="tricky-searches-heading"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-on-desk-muted)]"
          >
            Try a tricky search
          </h2>
          <button
            type="button"
            onClick={onBrowseAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-bright)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse all 600 companies</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {TRICKY_SEARCHES.map(({ query, note }) => (
            <button
              key={query}
              type="button"
              onClick={() => onPickQuery(query)}
              className="group inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-3.5 py-1.5 text-left text-xs transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="font-medium text-[var(--ink-on-desk)] group-hover:text-[var(--accent-bright)]">
                {query}
              </span>
              <span className="rounded bg-[var(--accent-soft-desk)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-bright)]">
                {note}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recently viewed */}
      {recentCompanies.length > 0 && (
        <section aria-labelledby="recent-viewed-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="recent-viewed-heading"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-on-desk-muted)]"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Recently viewed</span>
            </h2>
            <button
              type="button"
              onClick={onClearRecent}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-on-desk-faint)] transition-colors hover:text-[var(--ink-on-desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {recentCompanies.slice(0, 4).map((company) => (
              <button
                key={company.company_number}
                type="button"
                onClick={() => onOpenCompany(company)}
                className="paper-card flex flex-col items-start rounded-xl px-3.5 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="font-serif-display text-sm font-semibold leading-snug text-[var(--ink-on-paper)]">
                  {company.name}
                </span>
                <span className="font-mono-code mt-1 text-[11px] text-[var(--ink-on-paper-muted)]">
                  {company.company_number} · {company.state}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
