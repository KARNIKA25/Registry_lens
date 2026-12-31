import {
  ArrowUpRight,
  Compass,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import companiesCsv from '../companies.csv?raw';
import { CompareModal } from './components/CompareModal';
import { CompareTray } from './components/CompareTray';
import { CompanyCard } from './components/CompanyCard';
import { DetailDrawer } from './components/DetailDrawer';
import { FilterChips } from './components/FilterChips';
import { FilterPanel } from './components/FilterPanel';
import { HomeExtras } from './components/HomeExtras';
import { NoResultsState } from './components/NoResultsState';
import { SearchBar } from './components/SearchBar';
import { parseCompaniesCsv } from './lib/csv';
import {
  buildDuplicateGroups,
  buildSearchIndex,
  findRelatedCompanies,
  getDuplicateGroupKey,
  searchCompanies,
} from './lib/search';
import {
  clearRecentCins,
  loadPinnedCins,
  loadRecentCins,
  loadTheme,
  pushRecentCin,
  savePinnedCins,
  saveTheme,
  ThemeMode,
} from './lib/storage';
import { Company, CompanyStatus, IndianState, SearchFilters } from './lib/types';
import { readUrlState, writeUrlState } from './lib/urlState';

const PAGE_SIZE = 60;

export default function App() {
  const companies = useMemo(() => parseCompaniesCsv(companiesCsv), []);
  const searchIndex = useMemo(() => buildSearchIndex(companies), [companies]);
  const duplicateGroups = useMemo(
    () => buildDuplicateGroups(searchIndex),
    [searchIndex],
  );
  const companyByCin = useMemo(() => {
    const map = new Map<string, Company>();
    for (const c of companies) map.set(c.company_number, c);
    return map;
  }, [companies]);

  const initialUrl = useMemo(() => readUrlState(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [query, setQuery] = useState<string>(initialUrl.query);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialUrl.query);
  const [filters, setFilters] = useState<SearchFilters>(initialUrl.filters);
  const [browseMode, setBrowseMode] = useState<boolean>(
    initialUrl.filters.states.length > 0 ||
      initialUrl.filters.statuses.length > 0,
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const [recentCins, setRecentCins] = useState<string[]>(() => loadRecentCins());
  const [pinnedCins, setPinnedCins] = useState<string[]>(() => loadPinnedCins());
  const [compareView, setCompareView] = useState<
    | { mode: 'tray' }
    | { mode: 'group'; title: string; subtitle: string; companies: Company[] }
    | null
  >(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

  // Apply theme to <html> and mobile browser theme-color bar
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0d121a' : '#e9e2d4');
    }
  }, [theme]);

  // Debounce typing by ~120 ms
  useEffect(() => {
    if (query === debouncedQuery) return;
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Persist URL search state cleanly
  useEffect(() => {
    writeUrlState(debouncedQuery, filters);
  }, [debouncedQuery, filters]);

  // Reset pagination & keyboard highlight when results criteria change
  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
    setFocusedIndex(-1);
  }, [debouncedQuery, filters.states, filters.statuses]);

  const hasActiveFilters =
    filters.states.length > 0 || filters.statuses.length > 0;
  const activeFilterCount = filters.states.length + filters.statuses.length;

  // Keep search bar at top once the user starts typing, applies filters, or enters browse mode
  const isHero =
    query.trim().length === 0 && !hasActiveFilters && !browseMode;

  const response = useMemo(
    () => searchCompanies(searchIndex, debouncedQuery, filters),
    [searchIndex, debouncedQuery, filters],
  );

  const visibleResults = useMemo(
    () => response.results.slice(0, visibleLimit),
    [response.results, visibleLimit],
  );

  const pinnedCompanies = useMemo(
    () =>
      pinnedCins
        .map((cin) => companyByCin.get(cin))
        .filter((c): c is Company => Boolean(c)),
    [pinnedCins, companyByCin],
  );

  const recentCompanies = useMemo(
    () =>
      recentCins
        .map((cin) => companyByCin.get(cin))
        .filter((c): c is Company => Boolean(c)),
    [recentCins, companyByCin],
  );

  const relatedToSelected = useMemo(() => {
    if (!selectedCompany) return null;
    return findRelatedCompanies(searchIndex, selectedCompany);
  }, [searchIndex, selectedCompany]);

  const openCompany = useCallback((company: Company) => {
    setSelectedCompany(company);
    setRecentCins((prev) => pushRecentCin(prev, company.company_number));
  }, []);

  const togglePin = useCallback((company: Company) => {
    setPinnedCins((prev) => {
      const exists = prev.includes(company.company_number);
      let next: string[];
      if (exists) {
        next = prev.filter((c) => c !== company.company_number);
      } else {
        if (prev.length >= 3) return prev;
        next = [...prev, company.company_number];
      }
      savePinnedCins(next);
      return next;
    });
  }, []);

  const unpinCin = useCallback((cin: string) => {
    setPinnedCins((prev) => {
      const next = prev.filter((item) => item !== cin);
      savePinnedCins(next);
      return next;
    });
  }, []);

  const clearPinned = useCallback(() => {
    setPinnedCins([]);
    savePinnedCins([]);
    setCompareView((prev) => (prev?.mode === 'tray' ? null : prev));
  }, []);

  const toggleState = useCallback((state: IndianState) => {
    setBrowseMode(true);
    setFilters((prev) => {
      const exists = prev.states.includes(state);
      return {
        ...prev,
        states: exists
          ? prev.states.filter((s) => s !== state)
          : [...prev.states, state],
      };
    });
  }, []);

  const toggleStatus = useCallback((status: CompanyStatus) => {
    setBrowseMode(true);
    setFilters((prev) => {
      const exists = prev.statuses.includes(status);
      return {
        ...prev,
        statuses: exists
          ? prev.statuses.filter((s) => s !== status)
          : [...prev.statuses, status],
      };
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ states: [], statuses: [] });
  }, []);

  const applyImmediateQuery = useCallback((nextQuery: string) => {
    setQuery(nextQuery);
    setDebouncedQuery(nextQuery);
    setFocusedIndex(-1);
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

  const resetHome = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setFilters({ states: [], statuses: [] });
    setBrowseMode(false);
    setFocusedIndex(-1);
  }, []);

  const handleViewDuplicates = useCallback(
    (company: Company) => {
      const key = getDuplicateGroupKey(company);
      const group = duplicateGroups.get(key) ?? [company];
      setCompareView({
        mode: 'group',
        title: `${group.length} companies share this name`,
        subtitle: `Comparing all entries normalised to “${company.name}”. Differing fields are shaded.`,
        companies: group,
      });
    },
    [duplicateGroups],
  );

  const handleOpenTrayCompare = useCallback(() => {
    if (pinnedCompanies.length === 0) return;
    setCompareView({ mode: 'tray' });
  }, [pinnedCompanies.length]);

  // Global keyboard shortcuts: / focuses search, arrows move, Enter opens, Esc closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (compareView) {
          e.preventDefault();
          setCompareView(null);
          return;
        }
        if (selectedCompany) {
          e.preventDefault();
          setSelectedCompany(null);
          return;
        }
        if (mobileFiltersOpen) {
          e.preventDefault();
          setMobileFiltersOpen(false);
          return;
        }
        if (focusedIndex >= 0) {
          e.preventDefault();
          setFocusedIndex(-1);
          return;
        }
        if (document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
        return;
      }

      // Do not hijack / or arrow keys when a dialog/drawer is open
      if (compareView || selectedCompany || mobileFiltersOpen) return;

      if (e.key === '/' && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (isHero || visibleResults.length === 0) return;

      if (e.key === 'ArrowDown' && !isTyping) {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.min(visibleResults.length - 1, prev + 1);
          cardRefs.current[next]?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
          });
          return next;
        });
      } else if (e.key === 'ArrowUp' && !isTyping) {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev <= 0 ? -1 : prev - 1;
          if (next === -1) {
            searchInputRef.current?.focus();
          } else {
            cardRefs.current[next]?.scrollIntoView({
              behavior: 'smooth',
              block: 'nearest',
            });
          }
          return next;
        });
      } else if (e.key === 'Enter' && !isTyping && focusedIndex >= 0) {
        const chosen = visibleResults[focusedIndex];
        if (chosen) {
          e.preventDefault();
          openCompany(chosen.company);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    compareView,
    selectedCompany,
    mobileFiltersOpen,
    focusedIndex,
    isHero,
    visibleResults,
    openCompany,
  ]);

  // ArrowDown / Enter directly from the search input
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (visibleResults.length === 0 || isHero) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.currentTarget.blur();
      setFocusedIndex(0);
      cardRefs.current[0]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    } else if (e.key === 'Enter' && visibleResults.length === 1) {
      e.preventDefault();
      openCompany(visibleResults[0].company);
    }
  };

  const canPinMore = pinnedCins.length < 3;
  const activeCompareCompanies =
    compareView?.mode === 'group' ? compareView.companies : pinnedCompanies;

  // Keep compare tray modal closed automatically if user unpins the last company inside it
  const compareOpen =
    compareView !== null && activeCompareCompanies.length > 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="desk-surface relative min-h-dvh">
        {/* Persistent header keeping one single SearchBar mounted so focus & keystrokes never drop */}
        <header
          className={`z-20 pt-[env(safe-area-inset-top)] transition-colors ${
            isHero
              ? 'relative border-b border-transparent bg-transparent'
              : 'sticky top-0 border-b border-[var(--border-desk)] bg-[var(--bg-desk)]/92 backdrop-blur-md'
          }`}
        >
          <div
            className={`mx-auto flex max-w-7xl px-3 sm:px-6 ${
              isHero
                ? 'flex-wrap items-center gap-y-0 pt-3 pb-2'
                : 'flex-nowrap items-center gap-2 py-2.5 sm:gap-3 sm:py-3'
            }`}
          >
            {/* Child 0: Brand mark */}
            <button
              type="button"
              onClick={resetHome}
              className="group order-1 flex shrink-0 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              aria-label="Registry Lens home"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent)]/60 bg-[var(--accent-soft-desk)] text-[var(--accent-bright)]"
                aria-hidden="true"
              >
                <Compass className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <span
                className={`font-serif-display font-bold tracking-[-0.02em] text-[var(--ink-on-desk)] ${
                  isHero ? 'text-lg' : 'hidden text-base md:inline'
                }`}
              >
                Registry Lens
              </span>
            </button>

            {/* Child 1: Right controls */}
            <div
              className={`flex shrink-0 items-center gap-2 ${
                isHero ? 'order-1 ml-auto' : 'order-3'
              }`}
            >
              {isHero && (
                <span className="hidden rounded-full border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)]/80 px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-on-desk-muted)] sm:inline-flex">
                  Fictional sample data · 600 records
                </span>
              )}

              {!isHero && (
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  aria-label={`Open filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}`}
                  className="relative inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-2.5 text-xs font-semibold text-[var(--ink-on-desk)] transition-colors hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-3 lg:hidden"
                >
                  <SlidersHorizontal
                    className="h-4 w-4 text-[var(--accent-bright)]"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="font-mono-code flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                }
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light theme'
                    : 'Switch to dark theme'
                }
                title={
                  theme === 'dark'
                    ? 'Light reading room theme'
                    : 'Deep ink desk theme'
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] text-[var(--ink-on-desk)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {theme === 'dark' ? (
                  <Sun
                    className="h-4 w-4 text-[var(--accent-bright)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Moon
                    className="h-4 w-4 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {/* Child 2: Single persistent SearchBar (glides between center hero & docked top bar) */}
            <motion.div
              layout
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className={
                isHero
                  ? 'order-3 mx-auto mt-7 w-full max-w-2xl'
                  : 'order-2 min-w-0 flex-1'
              }
            >
              <SearchBar
                ref={searchInputRef}
                value={query}
                onChange={setQuery}
                onClear={() => applyImmediateQuery('')}
                onKeyDown={handleSearchKeyDown}
                isHero={isHero}
                resultCount={response.results.length}
                hasActiveFilters={hasActiveFilters}
              />
            </motion.div>

            {/* Child 3: Hero heading (above the search bar visually via order-2) */}
            <AnimatePresence initial={false}>
              {isHero && (
                <motion.div
                  key="hero-heading"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="order-2 mt-10 w-full text-center sm:mt-[12vh]"
                >
                  <div className="mx-auto max-w-2xl">
                    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-on-desk-muted)]">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--accent-bright)]"
                        aria-hidden="true"
                      />
                      <span>Corporate dossier index · Fictional data</span>
                    </p>

                    <h1 className="font-serif-display text-4xl font-bold leading-[1.08] tracking-[-0.025em] text-[var(--ink-on-desk)] sm:text-5xl md:text-6xl">
                      Track down the right company.
                    </h1>
                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--ink-on-desk-muted)] sm:text-base">
                      Search current names, former names, and company numbers — even
                      with typos, missing letters, swapped digits, or reordered words.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Main workspace */}
        <main
          className={`relative z-10 mx-auto max-w-7xl px-3 sm:px-6 ${
            pinnedCompanies.length > 0 ? 'pb-28' : 'pb-14'
          }`}
        >
          <AnimatePresence mode="wait">
            {isHero ? (
              <motion.div
                key="hero-extras-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center pb-8"
              >
                <HomeExtras
                  onPickQuery={applyImmediateQuery}
                  recentCompanies={recentCompanies}
                  onOpenCompany={openCompany}
                  onClearRecent={() => {
                    clearRecentCins();
                    setRecentCins([]);
                  }}
                  onBrowseAll={() => setBrowseMode(true)}
                />

                <footer className="mt-12 text-center text-[11px] text-[var(--ink-on-desk-faint)]">
                  Keyboard: <kbd className="font-mono-code rounded border border-[var(--border-desk-strong)] px-1 py-0.5">/</kbd> search ·{' '}
                  <kbd className="font-mono-code rounded border border-[var(--border-desk-strong)] px-1 py-0.5">↑↓</kbd> navigate ·{' '}
                  <kbd className="font-mono-code rounded border border-[var(--border-desk-strong)] px-1 py-0.5">Enter</kbd> open ·{' '}
                  <kbd className="font-mono-code rounded border border-[var(--border-desk-strong)] px-1 py-0.5">Esc</kbd> close
                  <p className="mt-2">
                    Note: All 600 companies in <span className="font-mono-code">companies.csv</span> are fictional sample data.
                  </p>
                </footer>
              </motion.div>
            ) : (
              <motion.div
                key="results-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex flex-col gap-5 pt-4 lg:flex-row lg:items-start lg:gap-6 lg:pt-5"
              >
                <FilterPanel
                  filters={filters}
                  facetCounts={response.facetCounts}
                  theme={theme}
                  onToggleState={toggleState}
                  onToggleStatus={toggleStatus}
                  onClearAll={clearFilters}
                  mobileOpen={mobileFiltersOpen}
                  onCloseMobile={() => setMobileFiltersOpen(false)}
                />

                <section
                  className="min-w-0 flex-1 space-y-4"
                  aria-label="Search results"
                >
                  {/* Summary & filter chips row */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p
                        className="text-sm text-[var(--ink-on-desk-muted)]"
                        aria-live="polite"
                      >
                        <strong className="font-semibold text-[var(--ink-on-desk)]">
                          {response.results.length}
                        </strong>{' '}
                        {response.results.length === 1 ? 'company' : 'companies'}
                        {response.isBrowseMode ? (
                          ' in registry view'
                        ) : (
                          <>
                            {' '}
                            for{' '}
                            <span className="font-mono-code text-[var(--ink-on-desk)]">
                              “{response.query}”
                            </span>
                          </>
                        )}
                        {response.hiddenByFiltersCount > 0 &&
                          response.results.length > 0 && (
                            <span className="ml-1.5 text-xs text-[var(--ink-on-desk-faint)]">
                              ({response.hiddenByFiltersCount} hidden by filters)
                            </span>
                          )}
                      </p>

                      <span className="text-[11px] text-[var(--ink-on-desk-faint)]">
                        Fictional sample data
                      </span>
                    </div>

                    <FilterChips
                      filters={filters}
                      onRemoveState={toggleState}
                      onRemoveStatus={toggleStatus}
                      onClearAll={clearFilters}
                    />
                  </div>

                  {/* Results list OR No results */}
                  {response.results.length === 0 ? (
                    <NoResultsState
                      query={response.query}
                      suggestions={response.suggestions}
                      hiddenByFiltersCount={response.hiddenByFiltersCount}
                      hasActiveFilters={hasActiveFilters}
                      onSelectSuggestion={applyImmediateQuery}
                      onClearFilters={clearFilters}
                    />
                  ) : (
                    <>
                      <div className="grid gap-3.5 md:grid-cols-2">
                        {visibleResults.map((result, idx) => {
                          const groupKey = getDuplicateGroupKey(result.company);
                          const dupCount =
                            duplicateGroups.get(groupKey)?.length ?? 1;
                          const isPinned = pinnedCins.includes(
                            result.company.company_number,
                          );

                          return (
                            <CompanyCard
                              key={result.company.company_number}
                              result={result}
                              duplicateCount={dupCount}
                              isPinned={isPinned}
                              canPinMore={canPinMore}
                              isFocused={focusedIndex === idx}
                              onOpen={openCompany}
                              onTogglePin={togglePin}
                              onViewDuplicates={handleViewDuplicates}
                              cardRef={(el) => {
                                cardRefs.current[idx] = el;
                              }}
                            />
                          );
                        })}
                      </div>

                      {response.results.length > visibleLimit && (
                        <div className="flex justify-center pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              setVisibleLimit((prev) => prev + PAGE_SIZE)
                            }
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-desk-strong)] bg-[var(--bg-desk-panel)] px-5 py-2 text-sm font-semibold text-[var(--ink-on-desk)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-desk-panel-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                          >
                            <span>
                              Show more (
                              {response.results.length - visibleLimit} remaining)
                            </span>
                            <ArrowUpRight className="h-4 w-4 text-[var(--accent-bright)]" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Compare Tray */}
        <CompareTray
          pinned={pinnedCompanies}
          onUnpin={unpinCin}
          onClear={clearPinned}
          onOpenCompare={handleOpenTrayCompare}
        />

        {/* Detail Drawer */}
        <DetailDrawer
          company={selectedCompany}
          related={relatedToSelected}
          isPinned={
            selectedCompany
              ? pinnedCins.includes(selectedCompany.company_number)
              : false
          }
          canPinMore={canPinMore}
          onClose={() => setSelectedCompany(null)}
          onSelectCompany={openCompany}
          onTogglePin={togglePin}
          onViewDuplicates={handleViewDuplicates}
        />

        {/* Compare Modal (shared by Compare Tray & Duplicate Name Group View) */}
        <CompareModal
          open={compareOpen}
          title={
            compareView?.mode === 'group'
              ? compareView.title
              : `Comparing ${activeCompareCompanies.length} ${activeCompareCompanies.length === 1 ? 'company' : 'companies'}`
          }
          subtitle={
            compareView?.mode === 'group'
              ? compareView.subtitle
              : 'Pinned companies compared side by side. Differing fields are shaded.'
          }
          companies={activeCompareCompanies}
          pinnedCins={pinnedCins}
          canPinMore={canPinMore}
          onClose={() => setCompareView(null)}
          onOpenCompany={(company) => {
            setCompareView(null);
            openCompany(company);
          }}
          onTogglePin={togglePin}
        />
      </div>
    </MotionConfig>
  );
}
