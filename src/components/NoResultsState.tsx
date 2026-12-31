import { FilterX, Lightbulb, SearchX, Sparkles } from 'lucide-react';
import { DidYouMeanSuggestion } from '../lib/types';

interface NoResultsStateProps {
  query: string;
  suggestions: DidYouMeanSuggestion[];
  hiddenByFiltersCount: number;
  hasActiveFilters: boolean;
  onSelectSuggestion: (value: string) => void;
  onClearFilters: () => void;
}

export function NoResultsState({
  query,
  suggestions,
  hiddenByFiltersCount,
  hasActiveFilters,
  onSelectSuggestion,
  onClearFilters,
}: NoResultsStateProps) {
  return (
    <section
      className="paper-card mx-auto w-full rounded-2xl p-6 sm:p-8"
      aria-live="polite"
      aria-label="No results found"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)] text-[var(--accent-on-paper)]">
          <SearchX className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="font-serif-display text-xl font-semibold text-[var(--ink-on-paper)] sm:text-2xl">
            No matching companies
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-on-paper-muted)]">
            {query ? (
              <>
                Nothing in the current view matched{' '}
                <span className="font-mono-code break-all rounded bg-[var(--bg-paper-alt)] px-1.5 py-0.5 font-semibold text-[var(--ink-on-paper)]">
                  “{query}”
                </span>
                {hasActiveFilters ? ' with your selected filters.' : '.'}
              </>
            ) : (
              'No companies match the combination of filters you selected.'
            )}
          </p>
        </div>
      </div>

      {/* 1. "Did you mean…?" with the closest names */}
      {suggestions.length > 0 && (
        <div className="mt-6 border-t border-[var(--border-paper)] pt-5">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-paper-muted)]">
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--accent-on-paper)]"
              aria-hidden="true"
            />
            <span>Did you mean…?</span>
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={`${suggestion.label}-${suggestion.isOldName}`}
                type="button"
                onClick={() => onSelectSuggestion(suggestion.label)}
                className="inline-flex min-h-9 flex-col items-start rounded-lg border border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)] px-3 py-1.5 text-left text-xs font-semibold text-[var(--ink-on-paper)] transition-colors hover:border-[var(--accent-on-paper)] hover:bg-[var(--accent-soft-paper)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)] sm:flex-row sm:items-center sm:gap-2"
              >
                <span>{suggestion.label}</span>
                {suggestion.isOldName && (
                  <span className="text-[10.5px] font-medium text-[var(--accent-on-paper)]">
                    (old name)
                  </span>
                )}
                {!suggestion.isOldName && suggestion.currentName && (
                  <span className="text-[10.5px] font-medium text-[var(--ink-on-paper-muted)]">
                    · {suggestion.currentName}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. If filters are hiding matches, say how many and offer one-click removal */}
      {hiddenByFiltersCount > 0 && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-dashed border-[var(--accent-on-paper)]/55 bg-[var(--accent-soft-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <FilterX
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-on-paper)]"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--ink-on-paper)]">
              <strong className="font-semibold text-[var(--accent-on-paper)]">
                {hiddenByFiltersCount}{' '}
                {hiddenByFiltersCount === 1 ? 'match is' : 'matches are'}
              </strong>{' '}
              hidden by your active filters.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-on-paper)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
          >
            Remove filters
          </button>
        </div>
      )}

      {/* 3. Tips */}
      <div className="mt-6 border-t border-[var(--border-paper)] pt-5">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-on-paper-muted)]">
          <Lightbulb
            className="h-3.5 w-3.5 text-[var(--accent-on-paper)]"
            aria-hidden="true"
          />
          <span>Search tips</span>
        </h3>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--ink-on-paper-muted)]">
          <li>Use fewer words (e.g., just the distinctive brand name).</li>
          <li>Try an old name if the company may have rebranded.</li>
          <li>Paste the company number (CIN) — even with spaces or a mistyped digit.</li>
        </ul>
      </div>
    </section>
  );
}
