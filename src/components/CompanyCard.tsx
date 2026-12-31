import {
  Building2,
  Calendar,
  History,
  IndianRupee,
  Layers,
  MapPin,
  Pin,
  PinOff,
  SearchCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDate, formatIndianCapital } from '../lib/format';
import { Company, SearchResult } from '../lib/types';
import { HighlightText } from './HighlightText';
import { StatusStamp } from './StatusStamp';

interface CompanyCardProps {
  result: SearchResult;
  duplicateCount: number;
  isPinned: boolean;
  canPinMore: boolean;
  isFocused: boolean;
  onOpen: (company: Company) => void;
  onTogglePin: (company: Company) => void;
  onViewDuplicates: (company: Company) => void;
  cardRef?: (el: HTMLElement | null) => void;
}

export function CompanyCard({
  result,
  duplicateCount,
  isPinned,
  canPinMore,
  isFocused,
  onOpen,
  onTogglePin,
  onViewDuplicates,
  cardRef,
}: CompanyCardProps) {
  const { company, matchLabel, matchField, isSuggestion, matchedRanges, numberDiffIndices } =
    result;
  const hasMatchReason = matchLabel.length > 0;
  const matchedOldName = matchField === 'old-name';

  return (
    <motion.article
      layout="position"
      ref={cardRef}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`paper-card relative flex flex-col rounded-xl p-4 sm:p-5 ${
        isFocused ? 'paper-card-focused' : ''
      }`}
      data-company-number={company.company_number}
    >
      {/* Top row: match reason + ink stamp */}
      <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {hasMatchReason ? (
            <span
              className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight ${
                isSuggestion
                  ? 'border border-dashed border-[var(--accent-on-paper)] bg-[var(--accent-soft-paper)] text-[var(--accent-on-paper)]'
                  : matchedOldName
                    ? 'border border-[var(--border-paper-strong)] bg-[var(--accent-soft-paper)] text-[var(--accent-on-paper)]'
                    : 'border border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)] text-[var(--ink-on-paper-muted)]'
              }`}
            >
              {isSuggestion ? (
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <SearchCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {isSuggestion ? 'Suggestion · not exact' : matchLabel}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-on-paper-faint)]">
              <Building2 className="h-3 w-3" aria-hidden="true" />
              <span>Registry entry</span>
            </span>
          )}
        </div>

        <StatusStamp status={company.status} />
      </div>

      {/* Main clickable body */}
      <button
        type="button"
        onClick={() => onOpen(company)}
        className="group -mx-1 rounded-lg px-1 py-0.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
        aria-label={`Open details for ${company.name}, ${company.company_number}`}
      >
        <h2 className="font-serif-display text-lg font-semibold leading-snug tracking-[-0.01em] text-[var(--ink-on-paper)] transition-colors group-hover:text-[var(--accent-on-paper)] sm:text-[1.22rem]">
          <HighlightText
            text={company.name}
            ranges={matchedRanges.currentName}
          />
        </h2>

        {company.old_name && (
          <p
            className={`mt-1 flex items-start gap-1.5 text-xs sm:text-[13px] ${
              matchedOldName
                ? 'font-medium text-[var(--ink-on-paper)]'
                : 'text-[var(--ink-on-paper-muted)]'
            }`}
          >
            <History
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                matchedOldName
                  ? 'text-[var(--accent-on-paper)]'
                  : 'text-[var(--ink-on-paper-faint)]'
              }`}
              aria-hidden="true"
            />
            <span>
              <span className="text-[var(--ink-on-paper-faint)]">Old name: </span>
              <HighlightText
                text={company.old_name}
                ranges={matchedRanges.oldName}
              />
            </span>
          </p>
        )}

        <p className="font-mono-code mt-2 inline-flex max-w-full flex-wrap items-center gap-x-2 text-xs font-medium tracking-wide text-[var(--ink-on-paper-muted)] sm:text-[13px]">
          <HighlightText
            text={company.company_number}
            ranges={matchedRanges.companyNumber}
            diffIndices={numberDiffIndices}
          />
          {isSuggestion && (
            <span className="font-sans text-[11px] font-semibold text-[var(--accent-on-paper)]">
              (check digit swap/typo)
            </span>
          )}
        </p>

        {/* Key facts row */}
        <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[var(--border-paper)] pt-3 text-xs sm:grid-cols-3">
          <div className="flex items-center gap-1.5 text-[var(--ink-on-paper-muted)]">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-[var(--ink-on-paper-faint)]"
              aria-hidden="true"
            />
            <dt className="sr-only">State</dt>
            <dd className="truncate font-medium text-[var(--ink-on-paper)]">
              {company.state}
            </dd>
          </div>

          <div className="flex items-center gap-1.5 text-[var(--ink-on-paper-muted)]">
            <Calendar
              className="h-3.5 w-3.5 shrink-0 text-[var(--ink-on-paper-faint)]"
              aria-hidden="true"
            />
            <dt className="sr-only">Incorporated</dt>
            <dd className="whitespace-nowrap">{formatDate(company.incorporated)}</dd>
          </div>

          <div className="col-span-2 flex items-center gap-1.5 text-[var(--ink-on-paper-muted)] sm:col-span-1">
            <IndianRupee
              className="h-3.5 w-3.5 shrink-0 text-[var(--ink-on-paper-faint)]"
              aria-hidden="true"
            />
            <dt className="sr-only">Paid-up capital</dt>
            <dd className="font-medium text-[var(--ink-on-paper)]">
              {formatIndianCapital(company.paid_up_capital_inr)}
            </dd>
          </div>
        </dl>
      </button>

      {/* Card actions: duplicate group button + pin/compare */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[var(--border-paper)] pt-2.5">
        <div>
          {duplicateCount > 1 ? (
            <button
              type="button"
              onClick={() => onViewDuplicates(company)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--accent-on-paper)]/30 bg-[var(--accent-soft-paper)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-on-paper)] transition-colors hover:bg-[var(--accent-on-paper)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)] sm:min-h-8"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{duplicateCount} companies with this name</span>
            </button>
          ) : (
            <span className="text-[11px] text-[var(--ink-on-paper-faint)]">
              Unique legal name
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onTogglePin(company)}
          disabled={!isPinned && !canPinMore}
          aria-pressed={isPinned}
          aria-label={
            isPinned
              ? `Remove ${company.name} from compare tray`
              : canPinMore
                ? `Pin ${company.name} to compare tray`
                : 'Compare tray is full (maximum 3 companies)'
          }
          title={
            !isPinned && !canPinMore
              ? 'Unpin a company first (max 3)'
              : isPinned
                ? 'Unpin from compare'
                : 'Pin to compare'
          }
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-8 ${
            isPinned
              ? 'border-[var(--accent-on-paper)] bg-[var(--accent-on-paper)] text-white hover:opacity-90'
              : 'border-[var(--border-paper-strong)] bg-transparent text-[var(--ink-on-paper-muted)] hover:border-[var(--accent-on-paper)] hover:text-[var(--accent-on-paper)]'
          }`}
        >
          {isPinned ? (
            <>
              <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pinned</span>
            </>
          ) : (
            <>
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Compare</span>
            </>
          )}
        </button>
      </div>
    </motion.article>
  );
}
