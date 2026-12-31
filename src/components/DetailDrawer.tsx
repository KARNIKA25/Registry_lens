import {
  Check,
  Copy,
  History,
  Layers,
  Pin,
  PinOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  decodeCIN,
  formatDate,
  formatExactINR,
  formatIndianCapital,
} from '../lib/format';
import { Company } from '../lib/types';
import { StatusStamp } from './StatusStamp';

interface DetailDrawerProps {
  company: Company | null;
  related: {
    exactNameMatches: Company[];
    oldNameLinks: Company[];
    coreNameVariants: Company[];
  } | null;
  isPinned: boolean;
  canPinMore: boolean;
  onClose: () => void;
  onSelectCompany: (company: Company) => void;
  onTogglePin: (company: Company) => void;
  onViewDuplicates: (company: Company) => void;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy fallback.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function DetailDrawer({
  company,
  related,
  isPinned,
  canPinMore,
  onClose,
  onSelectCompany,
  onTogglePin,
  onViewDuplicates,
}: DetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [company?.company_number]);

  const handleCopy = async () => {
    if (!company) return;
    const ok = await copyToClipboard(company.company_number);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const decoded = company ? decodeCIN(company.company_number) : null;

  return (
    <AnimatePresence>
      {company && decoded && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="thin-scroll paper-card relative flex h-full w-full max-w-xl flex-col overflow-y-auto rounded-none border-y-0 border-r-0 shadow-2xl sm:rounded-l-2xl"
          >
            {/* Sticky header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)]/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-sm sm:px-6">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-on-paper-muted)]">
                Company dossier
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTogglePin(company)}
                  disabled={!isPinned && !canPinMore}
                  aria-pressed={isPinned}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)] disabled:opacity-45 ${
                    isPinned
                      ? 'border-[var(--accent-on-paper)] bg-[var(--accent-on-paper)] text-white'
                      : 'border-[var(--border-paper-strong)] bg-[var(--bg-paper)] text-[var(--ink-on-paper)] hover:border-[var(--accent-on-paper)]'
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
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close company details"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-paper-strong)] bg-[var(--bg-paper)] text-[var(--ink-on-paper)] hover:bg-[var(--bg-paper-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
              {/* Name + Status */}
              <div>
                <div className="mb-3">
                  <StatusStamp status={company.status} />
                </div>
                <h2
                  id="detail-drawer-title"
                  className="font-serif-display text-2xl font-bold leading-tight text-[var(--ink-on-paper)] sm:text-[1.75rem]"
                >
                  {company.name}
                </h2>
                {company.old_name && (
                  <p className="mt-2 inline-flex items-start gap-1.5 rounded-lg border border-[var(--border-paper)] bg-[var(--bg-paper-alt)] px-2.5 py-1.5 text-sm text-[var(--ink-on-paper-muted)]">
                    <History
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-on-paper)]"
                      aria-hidden="true"
                    />
                    <span>
                      Formerly{' '}
                      <strong className="font-semibold text-[var(--ink-on-paper)]">
                        {company.old_name}
                      </strong>
                    </span>
                  </p>
                )}
              </div>

              {/* Company number + Copy button + Decoded CIN breakdown */}
              <section
                aria-labelledby="cin-breakdown-heading"
                className="rounded-xl border border-[var(--border-paper-strong)] bg-[var(--bg-paper-alt)]/75 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="cin-breakdown-heading"
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-on-paper-muted)]"
                  >
                    Company number (CIN)
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label={`Copy company number ${company.company_number}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-paper-strong)] bg-[var(--bg-paper)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-on-paper)] transition-colors hover:border-[var(--accent-on-paper)] hover:text-[var(--accent-on-paper)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--stamp-active)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy number</span>
                      </>
                    )}
                  </button>
                </div>

                {decoded.isValid ? (
                  <>
                    <div
                      className="font-mono-code mt-3 flex flex-wrap items-center gap-1 text-sm font-semibold sm:text-base"
                      aria-label={company.company_number}
                    >
                      <span className="rounded bg-[var(--bg-paper)] px-1.5 py-0.5 text-[var(--ink-on-paper-muted)] ring-1 ring-[var(--border-paper-strong)]">
                        {decoded.listingCode}
                      </span>
                      <span className="rounded bg-[var(--bg-paper)] px-1.5 py-0.5 text-[var(--ink-on-paper-muted)] ring-1 ring-[var(--border-paper-strong)]">
                        {decoded.industryCode}
                      </span>
                      <span className="rounded bg-[var(--accent-soft-paper)] px-1.5 py-0.5 text-[var(--accent-on-paper)] ring-1 ring-[var(--accent-on-paper)]/40">
                        {decoded.stateCode}
                      </span>
                      <span className="rounded bg-[var(--accent-soft-paper)] px-1.5 py-0.5 text-[var(--accent-on-paper)] ring-1 ring-[var(--accent-on-paper)]/40">
                        {decoded.year}
                      </span>
                      <span className="rounded bg-[var(--accent-soft-paper)] px-1.5 py-0.5 text-[var(--accent-on-paper)] ring-1 ring-[var(--accent-on-paper)]/40">
                        {decoded.entityTypeCode}
                      </span>
                      <span className="rounded bg-[var(--bg-paper)] px-1.5 py-0.5 text-[var(--ink-on-paper)] ring-1 ring-[var(--border-paper-strong)]">
                        {decoded.registrationNumber}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">State code</dt>
                        <dd className="mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                          <span className="font-mono-code text-[var(--accent-on-paper)]">
                            {decoded.stateCode}
                          </span>{' '}
                          · {decoded.stateName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">Year</dt>
                        <dd className="font-mono-code mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                          {decoded.year}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">
                          Entity ({decoded.entityTypeCode})
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                          {decoded.entityTypeLabel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">Listing</dt>
                        <dd className="mt-0.5 font-medium text-[var(--ink-on-paper)]">
                          {decoded.listingCode} · {decoded.listingLabel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">Industry code</dt>
                        <dd className="font-mono-code mt-0.5 font-medium text-[var(--ink-on-paper)]">
                          {decoded.industryCode}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-on-paper-faint)]">Reg. serial</dt>
                        <dd className="font-mono-code mt-0.5 font-medium text-[var(--ink-on-paper)]">
                          {decoded.registrationNumber}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <p className="font-mono-code mt-3 text-base font-semibold text-[var(--ink-on-paper)]">
                    {company.company_number}
                  </p>
                )}
              </section>

              {/* Facts grid */}
              <section aria-labelledby="facts-heading">
                <h3
                  id="facts-heading"
                  className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-on-paper-muted)]"
                >
                  Filing summary
                </h3>
                <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[var(--ink-on-paper-faint)]">State</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                      {company.state}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-on-paper-faint)]">
                      Incorporated
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                      {formatDate(company.incorporated)}{' '}
                      <span className="font-mono-code text-xs font-normal text-[var(--ink-on-paper-faint)]">
                        ({company.incorporated})
                      </span>
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[var(--ink-on-paper-faint)]">
                      Paid-up capital
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink-on-paper)]">
                      {formatIndianCapital(company.paid_up_capital_inr, {
                        verbose: true,
                      })}{' '}
                      <span className="font-mono-code text-xs font-normal text-[var(--ink-on-paper-muted)]">
                        ({formatExactINR(company.paid_up_capital_inr)})
                      </span>
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Similarly named companies */}
              {related &&
                (related.exactNameMatches.length > 0 ||
                  related.oldNameLinks.length > 0 ||
                  related.coreNameVariants.length > 0) && (
                  <section aria-labelledby="related-heading" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3
                        id="related-heading"
                        className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-on-paper-muted)]"
                      >
                        Similarly named companies
                      </h3>
                      {related.exactNameMatches.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onViewDuplicates(company)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-on-paper)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
                        >
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Compare all {related.exactNameMatches.length + 1} side by side
                          </span>
                        </button>
                      )}
                    </div>

                    {related.exactNameMatches.length > 0 && (
                      <RelatedList
                        label="Same normalised name"
                        items={related.exactNameMatches}
                        onSelect={onSelectCompany}
                      />
                    )}

                    {related.oldNameLinks.length > 0 && (
                      <RelatedList
                        label="Connected via old name"
                        items={related.oldNameLinks}
                        onSelect={onSelectCompany}
                      />
                    )}

                    {related.coreNameVariants.length > 0 && (
                      <RelatedList
                        label="Similar core name"
                        items={related.coreNameVariants.slice(0, 8)}
                        onSelect={onSelectCompany}
                      />
                    )}
                  </section>
                )}

              <p className="border-t border-[var(--border-paper)] pt-4 text-[11px] text-[var(--ink-on-paper-faint)]">
                Fictional dataset created for Registry Lens — not real corporate filings.
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function RelatedList({
  label,
  items,
  onSelect,
}: {
  label: string;
  items: Company[];
  onSelect: (company: Company) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium text-[var(--ink-on-paper-faint)]">
        {label} ({items.length})
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.company_number}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-3 text-left transition-colors hover:border-[var(--accent-on-paper)] hover:bg-[var(--bg-paper-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-paper)]"
            >
              <div className="min-w-0">
                <p className="font-serif-display truncate text-sm font-semibold text-[var(--ink-on-paper)]">
                  {item.name}
                </p>
                {item.old_name && (
                  <p className="truncate text-[11px] text-[var(--ink-on-paper-muted)]">
                    Old name: {item.old_name}
                  </p>
                )}
                <p className="font-mono-code mt-0.5 text-[11px] text-[var(--ink-on-paper-faint)]">
                  {item.company_number} · {item.state}
                </p>
              </div>
              <StatusStamp status={item.status} compact />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
