import {
  Company,
  CompanyStatus,
  DidYouMeanSuggestion,
  FacetCounts,
  IndexedCompany,
  IndianState,
  MatchTier,
  SearchFilters,
  SearchResponse,
  SearchResult,
  STATES,
  STATUSES,
  TextRange,
  TokenSpan,
} from './types';

const TOKEN_SYNONYMS: Record<string, string> = {
  pvt: 'private',
  ltd: 'limited',
};

const LEGAL_AND_FILLER_TOKENS = new Set([
  'private',
  'limited',
  'india',
  'co',
  'company',
  'llp',
  'inc',
  'corp',
  'corporation',
]);

const TIER_RANK: Record<MatchTier, number> = {
  'exact-number': 1,
  'exact-current-name': 2,
  'exact-old-name': 3,
  'prefix-or-all-words': 4,
  'close-spelling': 5,
};

/**
 * Strips spaces, hyphens and underscores and uppercases for CIN comparisons.
 */
export function normalizeNumber(input: string): string {
  return input.replace(/[\s_-]+/g, '').toUpperCase();
}

/**
 * Tokenizes a company name while preserving original start/end character offsets.
 * Punctuation, brackets and extra spaces are ignored; Pvt -> private, Ltd -> limited.
 */
export function tokenizeWithSpans(text: string): TokenSpan[] {
  const spans: TokenSpan[] = [];
  const regex = /[A-Za-z0-9]+/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const lower = raw.toLowerCase();
    const normalized = TOKEN_SYNONYMS[lower] ?? lower;
    spans.push({
      raw,
      normalized,
      start: match.index,
      end: match.index + raw.length,
    });
  }

  return spans;
}

export function normalizeLegalName(text: string): string {
  return tokenizeWithSpans(text)
    .map((t) => t.normalized)
    .join(' ');
}

export function normalizeCoreName(text: string): string {
  return tokenizeWithSpans(text)
    .filter((t) => !LEGAL_AND_FILLER_TOKENS.has(t.normalized))
    .map((t) => t.normalized)
    .join(' ');
}

/**
 * Normalised grouping key for identifying companies sharing the same legal name
 * (ignores case, punctuation, brackets, extra spaces, and Pvt/Ltd abbreviations).
 */
export function getDuplicateGroupKey(company: Company): string {
  return normalizeLegalName(company.name);
}

/**
 * Pre-computes normalized tokens and keys once when the CSV is loaded.
 */
export function buildSearchIndex(companies: Company[]): IndexedCompany[] {
  return companies.map((company) => {
    const legalTokenSpans = tokenizeWithSpans(company.name);
    const coreTokenSpans = legalTokenSpans.filter(
      (t) => !LEGAL_AND_FILLER_TOKENS.has(t.normalized),
    );
    const oldLegalTokenSpans = company.old_name
      ? tokenizeWithSpans(company.old_name)
      : [];
    const oldCoreTokenSpans = oldLegalTokenSpans.filter(
      (t) => !LEGAL_AND_FILLER_TOKENS.has(t.normalized),
    );

    const coreNormalized = coreTokenSpans.map((t) => t.normalized).join(' ');
    const oldCoreNormalized = oldCoreTokenSpans.map((t) => t.normalized).join(' ');

    return {
      ...company,
      normalizedNumber: normalizeNumber(company.company_number),
      legalNormalized: legalTokenSpans.map((t) => t.normalized).join(' '),
      coreNormalized,
      coreNoSpace: coreNormalized.replace(/ /g, ''),
      legalTokenSpans,
      coreTokenSpans,
      oldLegalNormalized: oldLegalTokenSpans.map((t) => t.normalized).join(' '),
      oldCoreNormalized,
      oldCoreNoSpace: oldCoreNormalized.replace(/ /g, ''),
      oldLegalTokenSpans,
      oldCoreTokenSpans,
    };
  });
}

/**
 * Optimal String Alignment (restricted Damerau-Levenshtein) distance.
 * Treats insertion, deletion, substitution and adjacent transposition each as cost 1.
 * Returns `maxDistance + 1` early if the distance exceeds `maxDistance`.
 */
export function damerauLevenshtein(
  a: string,
  b: string,
  maxDistance = Infinity,
): number {
  const m = a.length;
  const n = b.length;

  if (a === b) return 0;
  if (Math.abs(m - n) > maxDistance) return maxDistance + 1;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }

      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDistance) {
      return maxDistance + 1;
    }
  }

  return dp[m][n];
}

function getDiffIndices(query: string, target: string): number[] {
  const diff: number[] = [];
  if (query.length === target.length) {
    for (let i = 0; i < target.length; i++) {
      if (query[i] !== target[i]) diff.push(i);
    }
    return diff;
  }

  // Insertion or deletion: locate first divergence and mark the local site.
  let p = 0;
  while (p < query.length && p < target.length && query[p] === target[p]) {
    p++;
  }
  if (p < target.length) {
    diff.push(p);
  } else if (target.length > 0) {
    diff.push(target.length - 1);
  }
  return diff;
}

function mergeHighlightRanges(original: string, ranges: TextRange[]): TextRange[] {
  if (ranges.length <= 1) return ranges;

  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: TextRange[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    const gap = original.slice(prev.end, curr.start);
    if (curr.start <= prev.end || /^\s+$/.test(gap)) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }

  return merged;
}

function maxTokenEdits(tokenLength: number): number {
  if (tokenLength <= 3) return 0;
  if (tokenLength <= 6) return 1;
  return 2;
}

interface TokenMatchQuality {
  kind: 'exact' | 'prefix' | 'fuzzy';
  similarity: number;
  range: TextRange;
}

function evaluateTokenPair(
  qToken: string,
  cSpan: TokenSpan,
): TokenMatchQuality | null {
  const cToken = cSpan.normalized;

  if (qToken === cToken) {
    return {
      kind: 'exact',
      similarity: 1.0,
      range: { start: cSpan.start, end: cSpan.end },
    };
  }

  if (qToken.length >= 2 && cToken.startsWith(qToken)) {
    const ratio = qToken.length / cToken.length;
    return {
      kind: 'prefix',
      similarity: 0.86 + 0.11 * ratio,
      range: {
        start: cSpan.start,
        end: Math.min(cSpan.end, cSpan.start + qToken.length),
      },
    };
  }

  const budget = maxTokenEdits(qToken.length);
  if (budget === 0) return null;

  const dist = damerauLevenshtein(qToken, cToken, budget);
  if (dist > budget) return null;

  const maxLen = Math.max(qToken.length, cToken.length);
  const similarity = 1 - dist / maxLen;
  const minSim = qToken.length <= 6 ? 0.72 : 0.68;
  if (similarity < minSim) return null;

  return {
    kind: 'fuzzy',
    similarity,
    range: { start: cSpan.start, end: cSpan.end },
  };
}

interface NameMatchCandidate {
  tier: MatchTier;
  similarity: number;
  ranges: TextRange[];
}

function evaluateNameField(
  originalText: string,
  queryLegalNormalized: string,
  queryCoreNormalized: string,
  queryCoreTokens: string[],
  queryLegalTokens: string[],
  candidateLegalNormalized: string,
  candidateCoreNormalized: string,
  candidateCoreNoSpace: string,
  candidateLegalSpans: TokenSpan[],
  candidateCoreSpans: TokenSpan[],
  field: 'current-name' | 'old-name',
  isVeryShort: boolean,
): NameMatchCandidate | null {
  if (!originalText) return null;

  // Very short queries (1-2 chars): prefix matching only to avoid noise.
  if (isVeryShort) {
    const q = queryCoreTokens[0] ?? queryLegalTokens[0];
    if (!q) return null;
    const prefixSpans = candidateCoreSpans.filter((s) =>
      s.normalized.startsWith(q),
    );
    if (prefixSpans.length === 0) return null;

    const first = prefixSpans[0];
    const startsFull = candidateCoreNormalized.startsWith(q);
    return {
      tier: 'prefix-or-all-words',
      similarity: startsFull
        ? 0.9 + 0.05 * (q.length / Math.max(1, candidateCoreNormalized.length))
        : 0.78 + 0.05 * (q.length / Math.max(1, first.normalized.length)),
      ranges: prefixSpans.map((s) => ({
        start: s.start,
        end: Math.min(s.end, s.start + q.length),
      })),
    };
  }

  // Fallback when user typed only legal/filler words like "Private Limited" or "India".
  const useLegalOnly = queryCoreTokens.length === 0;
  const activeQueryTokens = useLegalOnly ? queryLegalTokens : queryCoreTokens;
  const activeCandidateSpans = useLegalOnly
    ? candidateLegalSpans
    : candidateCoreSpans;
  const activeQueryNorm = useLegalOnly
    ? queryLegalNormalized
    : queryCoreNormalized;
  const activeCandidateNorm = useLegalOnly
    ? candidateLegalNormalized
    : candidateCoreNormalized;

  if (activeQueryTokens.length === 0 || activeCandidateSpans.length === 0) {
    return null;
  }

  // 1. Exact normalised match (legal exact beats core-only exact slightly).
  const isLegalExact = queryLegalNormalized === candidateLegalNormalized;
  const isCoreExact =
    !useLegalOnly && queryCoreNormalized === candidateCoreNormalized;

  if (isLegalExact || isCoreExact) {
    const exactTier: MatchTier =
      field === 'current-name' ? 'exact-current-name' : 'exact-old-name';

    const rangesToHighlight = isLegalExact
      ? candidateLegalSpans.map((s) => ({ start: s.start, end: s.end }))
      : candidateCoreSpans.map((s) => ({ start: s.start, end: s.end }));

    return {
      tier: exactTier,
      similarity: isLegalExact ? 1.0 : 0.99,
      ranges: mergeHighlightRanges(originalText, rangesToHighlight),
    };
  }

  // 2. Optimal one-to-one token matching (handles partial words, any order, typos).
  let bestScore = -1;
  let bestHasFuzzy = false;
  let bestRanges: TextRange[] = [];
  let bestOrderBonus = 0;

  if (activeQueryTokens.length <= activeCandidateSpans.length) {
    const optionsPerQuery = activeQueryTokens.map((qTok) => {
      const opts: Array<{ cIdx: number; quality: TokenMatchQuality }> = [];
      for (let cIdx = 0; cIdx < activeCandidateSpans.length; cIdx++) {
        const quality = evaluateTokenPair(qTok, activeCandidateSpans[cIdx]);
        if (quality) opts.push({ cIdx, quality });
      }
      return opts;
    });

    if (optionsPerQuery.every((opts) => opts.length > 0)) {
      const used = new Set<number>();
      const chosenIndices: number[] = [];
      const chosenQualities: TokenMatchQuality[] = [];

      const dfs = (qIdx: number, sumSim: number, hasFuzzy: boolean) => {
        if (qIdx === activeQueryTokens.length) {
          let inOrder = true;
          for (let i = 1; i < chosenIndices.length; i++) {
            if (chosenIndices[i] < chosenIndices[i - 1]) {
              inOrder = false;
              break;
            }
          }
          const avgSim = sumSim / activeQueryTokens.length;
          const coverage =
            activeQueryTokens.length / activeCandidateSpans.length;
          const orderBonus = inOrder ? 0.015 : 0;
          const composite = avgSim * 0.9 + coverage * 0.085 + orderBonus;

          if (composite > bestScore) {
            bestScore = composite;
            bestHasFuzzy = hasFuzzy;
            bestOrderBonus = orderBonus;
            bestRanges = chosenQualities.map((q) => q.range);
          }
          return;
        }

        for (const opt of optionsPerQuery[qIdx]) {
          if (used.has(opt.cIdx)) continue;
          used.add(opt.cIdx);
          chosenIndices.push(opt.cIdx);
          chosenQualities.push(opt.quality);

          dfs(
            qIdx + 1,
            sumSim + opt.quality.similarity,
            hasFuzzy || opt.quality.kind === 'fuzzy',
          );

          used.delete(opt.cIdx);
          chosenIndices.pop();
          chosenQualities.pop();
        }
      };

      dfs(0, 0, false);
    }
  }

  // Full-string prefix check for clean ranking inside prefix-or-all-words.
  const isWholePrefix = activeCandidateNorm.startsWith(activeQueryNorm);

  if (bestScore >= 0) {
    if (!bestHasFuzzy) {
      const coverage = activeQueryTokens.length / activeCandidateSpans.length;
      const prefixBonus = isWholePrefix ? 0.04 : 0;
      const rawSim = Math.min(
        0.98,
        0.78 +
          0.11 * bestScore +
          0.04 * coverage +
          prefixBonus +
          bestOrderBonus,
      );
      return {
        tier: 'prefix-or-all-words',
        similarity: rawSim,
        ranges: mergeHighlightRanges(originalText, bestRanges),
      };
    }

    return {
      tier: 'close-spelling',
      similarity: Math.min(0.95, bestScore),
      ranges: mergeHighlightRanges(originalText, bestRanges),
    };
  }

  // 3. Whole core phrase without spaces (catches merged/split words like "blue peak infra").
  if (!useLegalOnly && candidateCoreNoSpace.length > 0) {
    const queryNoSpace = queryCoreTokens.join('');
    if (queryNoSpace.length >= 4) {
      const budget = queryNoSpace.length >= 8 ? 2 : 1;
      const dist = damerauLevenshtein(
        queryNoSpace,
        candidateCoreNoSpace,
        budget,
      );
      if (dist <= budget) {
        const maxLen = Math.max(
          queryNoSpace.length,
          candidateCoreNoSpace.length,
        );
        const similarity = 1 - dist / maxLen;
        if (similarity >= 0.78) {
          return {
            tier: 'close-spelling',
            similarity,
            ranges: mergeHighlightRanges(
              originalText,
              candidateCoreSpans.map((s) => ({ start: s.start, end: s.end })),
            ),
          };
        }
      }
    }
  }

  return null;
}

interface NumberMatchCandidate {
  tier: MatchTier;
  similarity: number;
  ranges: TextRange[];
  isSuggestion: boolean;
  diffIndices: number[];
}

function findNumberSubstringRange(
  displayNumber: string,
  normalizedQuery: string,
): TextRange[] {
  const normChars: Array<{ ch: string; idx: number }> = [];
  for (let i = 0; i < displayNumber.length; i++) {
    const ch = displayNumber[i];
    if (!/[\s_-]/.test(ch)) {
      normChars.push({ ch: ch.toUpperCase(), idx: i });
    }
  }

  const normStr = normChars.map((c) => c.ch).join('');
  const pos = normStr.indexOf(normalizedQuery);
  if (pos < 0) return [];

  const start = normChars[pos].idx;
  const end = normChars[pos + normalizedQuery.length - 1].idx + 1;
  return [{ start, end }];
}

function evaluateNumber(
  company: IndexedCompany,
  rawQueryTrimmed: string,
  queryNumber: string,
  isVeryShort: boolean,
): NumberMatchCandidate | null {
  if (!queryNumber) return null;

  // Company-number queries must be alphanumeric (ignoring spaces/hyphens/underscores)
  // and contain at least one digit, except short prefix queries like "u" or "U1".
  const isAlnum = /^[A-Z0-9]+$/.test(queryNumber);
  if (!isAlnum) return null;

  const hasDigit = /\d/.test(queryNumber);

  // Reject multi-word pure-letter phrases that could accidentally match letters inside CINs.
  if (!hasDigit && !isVeryShort) return null;
  if (!hasDigit && isVeryShort && rawQueryTrimmed.includes(' ')) return null;

  // 1. Exact CIN match (ignoring spaces & case).
  if (queryNumber === company.normalizedNumber) {
    return {
      tier: 'exact-number',
      similarity: 1.0,
      ranges: [{ start: 0, end: company.company_number.length }],
      isSuggestion: false,
      diffIndices: [],
    };
  }

  // 2. Very short query: prefix match only.
  if (isVeryShort) {
    if (hasDigit && company.normalizedNumber.startsWith(queryNumber)) {
      return {
        tier: 'prefix-or-all-words',
        similarity: 0.85,
        ranges: findNumberSubstringRange(company.company_number, queryNumber),
        isSuggestion: false,
        diffIndices: [],
      };
    }
    return null;
  }

  // 3. Partial number (prefix or substring).
  if (hasDigit && queryNumber.length >= 3) {
    const pos = company.normalizedNumber.indexOf(queryNumber);
    if (pos === 0) {
      return {
        tier: 'prefix-or-all-words',
        similarity: 0.88 + 0.1 * (queryNumber.length / company.normalizedNumber.length),
        ranges: findNumberSubstringRange(company.company_number, queryNumber),
        isSuggestion: false,
        diffIndices: [],
      };
    }
    if (pos > 0) {
      return {
        tier: 'prefix-or-all-words',
        similarity: 0.74 + 0.18 * (queryNumber.length / company.normalizedNumber.length),
        ranges: findNumberSubstringRange(company.company_number, queryNumber),
        isSuggestion: false,
        diffIndices: [],
      };
    }
  }

  // 4. Near CIN match for one mistyped, inserted, deleted or swapped character.
  // Always labelled as a suggestion, never exact.
  if (hasDigit && queryNumber.length >= 10) {
    const lenDiff = Math.abs(
      queryNumber.length - company.normalizedNumber.length,
    );
    if (lenDiff <= 1) {
      const dist = damerauLevenshtein(
        queryNumber,
        company.normalizedNumber,
        1,
      );
      if (dist === 1) {
        return {
          tier: 'close-spelling',
          similarity: 0.96,
          ranges: [],
          isSuggestion: true,
          diffIndices: getDiffIndices(queryNumber, company.normalizedNumber),
        };
      }
    }
  }

  return null;
}

function compareResults(a: SearchResult, b: SearchResult): number {
  if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;

  const simDiff = b.similarity - a.similarity;
  if (Math.abs(simDiff) > 1e-6) return simDiff;

  const aActive = a.company.status === 'Active' ? 0 : 1;
  const bActive = b.company.status === 'Active' ? 0 : 1;
  if (aActive !== bActive) return aActive - bActive;

  const nameCmp = a.company.name.localeCompare(b.company.name);
  if (nameCmp !== 0) return nameCmp;

  return a.company.company_number.localeCompare(b.company.company_number);
}

function matchesCompanyForQuery(
  company: IndexedCompany,
  rawQueryTrimmed: string,
  queryNumber: string,
  queryLegalNormalized: string,
  queryCoreNormalized: string,
  queryCoreTokens: string[],
  queryLegalTokens: string[],
  isVeryShort: boolean,
): SearchResult | null {
  const candidates: SearchResult[] = [];

  const numMatch = evaluateNumber(
    company,
    rawQueryTrimmed,
    queryNumber,
    isVeryShort,
  );
  if (numMatch) {
    candidates.push({
      company,
      tier: numMatch.tier,
      tierRank: TIER_RANK[numMatch.tier],
      similarity: numMatch.similarity,
      matchField: 'number',
      matchLabel: numMatch.isSuggestion
        ? 'Suggested number'
        : 'Company number',
      isSuggestion: numMatch.isSuggestion,
      matchedRanges: {
        currentName: [],
        oldName: [],
        companyNumber: numMatch.ranges,
      },
      numberDiffIndices: numMatch.diffIndices,
    });
  }

  const currentMatch = evaluateNameField(
    company.name,
    queryLegalNormalized,
    queryCoreNormalized,
    queryCoreTokens,
    queryLegalTokens,
    company.legalNormalized,
    company.coreNormalized,
    company.coreNoSpace,
    company.legalTokenSpans,
    company.coreTokenSpans,
    'current-name',
    isVeryShort,
  );
  if (currentMatch) {
    candidates.push({
      company,
      tier: currentMatch.tier,
      tierRank: TIER_RANK[currentMatch.tier],
      similarity: currentMatch.similarity,
      matchField: 'current-name',
      matchLabel:
        currentMatch.tier === 'close-spelling'
          ? 'Close spelling'
          : 'Current name',
      isSuggestion: false,
      matchedRanges: {
        currentName: currentMatch.ranges,
        oldName: [],
        companyNumber: [],
      },
      numberDiffIndices: [],
    });
  }

  if (company.old_name) {
    const oldMatch = evaluateNameField(
      company.old_name,
      queryLegalNormalized,
      queryCoreNormalized,
      queryCoreTokens,
      queryLegalTokens,
      company.oldLegalNormalized,
      company.oldCoreNormalized,
      company.oldCoreNoSpace,
      company.oldLegalTokenSpans,
      company.oldCoreTokenSpans,
      'old-name',
      isVeryShort,
    );
    if (oldMatch) {
      candidates.push({
        company,
        tier: oldMatch.tier,
        tierRank: TIER_RANK[oldMatch.tier],
        similarity:
          oldMatch.tier === 'exact-old-name'
            ? oldMatch.similarity
            : oldMatch.similarity - 0.005,
        matchField: 'old-name',
        matchLabel:
          oldMatch.tier === 'close-spelling'
            ? `Close spelling · Old name: ${company.old_name}`
            : `Old name: ${company.old_name}`,
        isSuggestion: false,
        matchedRanges: {
          currentName: [],
          oldName: oldMatch.ranges,
          companyNumber: [],
        },
        numberDiffIndices: [],
      });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort(compareResults);
  return candidates[0];
}

function emptyFacetCounts(): FacetCounts {
  const states = Object.fromEntries(
    STATES.map((s) => [s, 0]),
  ) as Record<IndianState, number>;
  const statuses = Object.fromEntries(
    STATUSES.map((s) => [s, 0]),
  ) as Record<CompanyStatus, number>;
  return { states, statuses };
}

function computeDisjunctiveFacets(
  allMatches: SearchResult[],
  filters: SearchFilters,
): FacetCounts {
  const counts = emptyFacetCounts();
  const stateSet = new Set(filters.states);
  const statusSet = new Set(filters.statuses);

  for (const match of allMatches) {
    const { state, status } = match.company;
    const passesStatus = statusSet.size === 0 || statusSet.has(status);
    const passesState = stateSet.size === 0 || stateSet.has(state);

    if (passesStatus) {
      counts.states[state] = (counts.states[state] ?? 0) + 1;
    }
    if (passesState) {
      counts.statuses[status] = (counts.statuses[status] ?? 0) + 1;
    }
  }

  return counts;
}

function charBigrams(text: string): Set<string> {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const set = new Set<string>();
  if (clean.length < 2) {
    if (clean.length === 1) set.add(clean);
    return set;
  }
  for (let i = 0; i < clean.length - 1; i++) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

function diceCoefficient(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let overlap = 0;
  for (const item of a) {
    if (b.has(item)) overlap++;
  }
  return (2 * overlap) / (a.size + b.size);
}

/**
 * Generates closest name suggestions ("Did you mean…?") for empty search results.
 */
export function getDidYouMeanSuggestions(
  index: IndexedCompany[],
  rawQuery: string,
  limit = 4,
): DidYouMeanSuggestion[] {
  const qNumber = normalizeNumber(rawQuery);
  const qNorm = normalizeCoreName(rawQuery) || normalizeLegalName(rawQuery);
  if (!qNorm && !qNumber) return [];

  const qCompact = qNorm.replace(/ /g, '');
  const qBigrams = charBigrams(qCompact);
  const looksLikeNumber =
    qNumber.length >= 6 && /^[A-Z0-9]+$/.test(qNumber) && /\d/.test(qNumber);

  const seen = new Set<string>();
  const scored: DidYouMeanSuggestion[] = [];

  if (looksLikeNumber) {
    const qNumBigrams = charBigrams(qNumber);
    for (const c of index) {
      const dist = damerauLevenshtein(qNumber, c.normalizedNumber);
      const maxLen = Math.max(qNumber.length, c.normalizedNumber.length, 1);
      const editSim = 1 - dist / maxLen;
      const bgSim = diceCoefficient(qNumBigrams, charBigrams(c.normalizedNumber));
      const score = editSim * 0.65 + bgSim * 0.35;
      if (score >= 0.45 && !seen.has(c.company_number)) {
        seen.add(c.company_number);
        scored.push({
          label: c.company_number,
          score,
          isOldName: false,
          currentName: c.name,
        });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
    if (scored.length > 0) return scored.slice(0, limit);
  }

  const scoreCandidate = (
    displayLabel: string,
    coreNorm: string,
    isOldName: boolean,
    currentName?: string,
  ) => {
    const key = coreNorm || displayLabel.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);

    const cCompact = coreNorm.replace(/ /g, '');
    const bgScore = diceCoefficient(qBigrams, charBigrams(cCompact));

    // Also measure distance against individual words and full core name.
    const words = coreNorm.split(' ').filter(Boolean);
    let bestWordSim = 0;
    for (const w of words) {
      const dist = damerauLevenshtein(qCompact, w);
      const sim = 1 - dist / Math.max(qCompact.length, w.length, 1);
      if (sim > bestWordSim) bestWordSim = sim;
    }

    const fullDist = damerauLevenshtein(qCompact, cCompact);
    const fullSim = 1 - fullDist / Math.max(qCompact.length, cCompact.length, 1);

    const score = bgScore * 0.45 + bestWordSim * 0.35 + fullSim * 0.2;
    scored.push({
      label: displayLabel,
      score,
      isOldName,
      currentName,
    });
  };

  for (const c of index) {
    scoreCandidate(c.name, c.coreNormalized, false);
    if (c.old_name) {
      scoreCandidate(c.old_name, c.oldCoreNormalized, true, c.name);
    }
  }

  scored.sort(
    (a, b) => b.score - a.score || a.label.localeCompare(b.label),
  );

  return scored.slice(0, limit);
}

/**
 * Main pure search function: parses query, ranks matches, applies filters,
 * computes disjunctive facet counts and fallback suggestions.
 */
export function searchCompanies(
  index: IndexedCompany[],
  rawQuery: string,
  filters: SearchFilters = { states: [], statuses: [] },
): SearchResponse {
  const trimmed = rawQuery.trim();
  const isBrowseMode = trimmed.length === 0;

  let allMatches: SearchResult[];

  if (isBrowseMode) {
    allMatches = [...index]
      .sort((a, b) => {
        const aActive = a.status === 'Active' ? 0 : 1;
        const bActive = b.status === 'Active' ? 0 : 1;
        if (aActive !== bActive) return aActive - bActive;
        const nameCmp = a.name.localeCompare(b.name);
        if (nameCmp !== 0) return nameCmp;
        return a.company_number.localeCompare(b.company_number);
      })
      .map((company) => ({
        company,
        tier: 'exact-current-name' as MatchTier,
        tierRank: 0,
        similarity: 1,
        matchField: 'current-name' as const,
        matchLabel: '',
        isSuggestion: false,
        matchedRanges: { currentName: [], oldName: [], companyNumber: [] },
        numberDiffIndices: [],
      }));
  } else {
    const queryNumber = normalizeNumber(trimmed);
    const queryLegalSpans = tokenizeWithSpans(trimmed);
    const queryLegalTokens = queryLegalSpans.map((t) => t.normalized);
    const queryCoreTokens = queryLegalTokens.filter(
      (t) => !LEGAL_AND_FILLER_TOKENS.has(t),
    );
    const queryLegalNormalized = queryLegalTokens.join(' ');
    const queryCoreNormalized = queryCoreTokens.join(' ');
    const isVeryShort =
      queryNumber.length <= 2 ||
      (queryLegalTokens.length === 1 && queryLegalTokens[0].length <= 2);

    allMatches = [];
    for (const company of index) {
      const result = matchesCompanyForQuery(
        company,
        trimmed,
        queryNumber,
        queryLegalNormalized,
        queryCoreNormalized,
        queryCoreTokens,
        queryLegalTokens,
        isVeryShort,
      );
      if (result) allMatches.push(result);
    }

    allMatches.sort(compareResults);
  }

  const stateSet = new Set(filters.states);
  const statusSet = new Set(filters.statuses);

  const results = allMatches.filter((m) => {
    if (stateSet.size > 0 && !stateSet.has(m.company.state)) return false;
    if (statusSet.size > 0 && !statusSet.has(m.company.status)) return false;
    return true;
  });

  const facetCounts = computeDisjunctiveFacets(allMatches, filters);
  const hiddenByFiltersCount = allMatches.length - results.length;

  const suggestions =
    !isBrowseMode && allMatches.length === 0
      ? getDidYouMeanSuggestions(index, trimmed, 4)
      : [];

  return {
    query: trimmed,
    isBrowseMode,
    results,
    allMatches,
    hiddenByFiltersCount,
    facetCounts,
    suggestions,
  };
}

/**
 * Returns a map from duplicate group key (normalised legal name) to all companies in that group.
 */
export function buildDuplicateGroups(
  index: IndexedCompany[],
): Map<string, IndexedCompany[]> {
  const groups = new Map<string, IndexedCompany[]>();
  for (const company of index) {
    const key = company.legalNormalized;
    const list = groups.get(key);
    if (list) list.push(company);
    else groups.set(key, [company]);
  }
  return groups;
}

/**
 * Finds related companies for the detail drawer:
 * - Same exact normalised name
 * - Old-name cross-references (another company's old name matches this current name, or vice versa)
 * - Same core name with different legal ending / (India)
 */
export function findRelatedCompanies(
  index: IndexedCompany[],
  target: Company,
): {
  exactNameMatches: Company[];
  oldNameLinks: Company[];
  coreNameVariants: Company[];
} {
  const targetLegal = normalizeLegalName(target.name);
  const targetCore = normalizeCoreName(target.name);
  const targetOldLegal = target.old_name
    ? normalizeLegalName(target.old_name)
    : '';
  const targetOldCore = target.old_name
    ? normalizeCoreName(target.old_name)
    : '';

  const exactNameMatches: Company[] = [];
  const oldNameLinks: Company[] = [];
  const coreNameVariants: Company[] = [];

  for (const c of index) {
    if (c.company_number === target.company_number) continue;

    if (c.legalNormalized === targetLegal) {
      exactNameMatches.push(c);
      continue;
    }

    const otherOldMatchesTarget =
      Boolean(c.oldLegalNormalized) &&
      (c.oldLegalNormalized === targetLegal ||
        (Boolean(targetCore) && c.oldCoreNormalized === targetCore));
    const targetOldMatchesOther =
      Boolean(targetOldLegal) &&
      (c.legalNormalized === targetOldLegal ||
        (Boolean(targetOldCore) && c.coreNormalized === targetOldCore));

    if (otherOldMatchesTarget || targetOldMatchesOther) {
      oldNameLinks.push(c);
      continue;
    }

    if (targetCore && c.coreNormalized === targetCore) {
      coreNameVariants.push(c);
    }
  }

  return {
    exactNameMatches,
    oldNameLinks,
    coreNameVariants,
  };
}
