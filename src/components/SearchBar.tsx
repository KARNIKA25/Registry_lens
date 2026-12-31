import { Search, X } from 'lucide-react';
import { forwardRef } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  isHero: boolean;
  resultCount: number;
  hasActiveFilters: boolean;
}

export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  function SearchBar(
    {
      value,
      onChange,
      onClear,
      onKeyDown,
      isHero,
      resultCount,
      hasActiveFilters,
    },
    ref,
  ) {
    return (
      <div className="search-shell relative flex w-full items-center rounded-xl transition-shadow">
        <Search
          className={`shrink-0 text-[var(--accent-on-paper)] ${
            isHero ? 'ml-4 h-5 w-5 sm:ml-5 sm:h-6 sm:w-6' : 'ml-3.5 h-5 w-5'
          }`}
          strokeWidth={2.1}
          aria-hidden="true"
        />

        <label htmlFor="company-search-input" className="sr-only">
          Search companies by current name, old name, or company number
        </label>

        <input
          id="company-search-input"
          ref={ref}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={
            isHero
              ? 'Search name, old name, or CIN — typos welcome'
              : 'Search name, old name, or CIN…'
          }
          className={`w-full min-w-0 bg-transparent text-base text-[var(--ink-on-paper)] placeholder:text-[var(--ink-on-paper-faint)] focus:outline-none [&::-webkit-search-cancel-button]:hidden ${
            isHero
              ? 'px-3 py-4 sm:px-4 sm:py-5 sm:text-lg'
              : 'px-2.5 py-2.5 sm:px-3 sm:py-3'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search query"
            className="mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-on-paper-muted)] transition-colors hover:bg-[var(--bg-paper-alt)] hover:text-[var(--ink-on-paper)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <div
          className={`hidden shrink-0 items-center gap-2 pr-3 sm:flex ${
            isHero ? 'pr-4' : 'pr-3'
          }`}
        >
          {(value.trim().length > 0 || hasActiveFilters) && (
            <span
              className="font-mono-code rounded-md bg-[var(--bg-paper-alt)] px-2 py-1 text-xs font-medium text-[var(--ink-on-paper-muted)]"
              aria-live="polite"
            >
              {resultCount} {resultCount === 1 ? 'hit' : 'hits'}
            </span>
          )}
          <kbd
            className="font-mono-code rounded border border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-on-paper-muted)]"
            title="Press / anywhere to focus search"
          >
            /
          </kbd>
        </div>
      </div>
    );
  },
);
