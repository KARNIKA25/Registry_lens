export const STATES = [
  'Uttar Pradesh',
  'Delhi',
  'Gujarat',
  'Rajasthan',
  'Karnataka',
  'Maharashtra',
  'West Bengal',
  'Tamil Nadu',
  'Kerala',
  'Telangana',
] as const;

export type IndianState = (typeof STATES)[number];

export const STATUSES = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
] as const;

export type CompanyStatus = (typeof STATUSES)[number];

export interface Company {
  company_number: string;
  name: string;
  old_name: string;
  state: IndianState;
  incorporated: string;
  status: CompanyStatus;
  paid_up_capital_inr: number;
}

export interface TokenSpan {
  raw: string;
  normalized: string;
  start: number;
  end: number;
}

export interface IndexedCompany extends Company {
  normalizedNumber: string;
  legalNormalized: string;
  coreNormalized: string;
  coreNoSpace: string;
  legalTokenSpans: TokenSpan[];
  coreTokenSpans: TokenSpan[];
  oldLegalNormalized: string;
  oldCoreNormalized: string;
  oldCoreNoSpace: string;
  oldLegalTokenSpans: TokenSpan[];
  oldCoreTokenSpans: TokenSpan[];
}

export type MatchTier =
  | 'exact-number'
  | 'exact-current-name'
  | 'exact-old-name'
  | 'prefix-or-all-words'
  | 'close-spelling';

export type MatchField = 'number' | 'current-name' | 'old-name';

export interface TextRange {
  start: number;
  end: number;
}

export interface MatchedRanges {
  currentName: TextRange[];
  oldName: TextRange[];
  companyNumber: TextRange[];
}

export interface SearchResult {
  company: Company;
  tier: MatchTier;
  tierRank: number;
  similarity: number;
  matchField: MatchField;
  matchLabel: string;
  isSuggestion: boolean;
  matchedRanges: MatchedRanges;
  /** Character indices in company_number that differ when suggesting a near CIN match. */
  numberDiffIndices: number[];
}

export interface SearchFilters {
  states: IndianState[];
  statuses: CompanyStatus[];
}

export interface FacetCounts {
  states: Record<IndianState, number>;
  statuses: Record<CompanyStatus, number>;
}

export interface DidYouMeanSuggestion {
  label: string;
  score: number;
  isOldName: boolean;
  currentName?: string;
}

export interface SearchResponse {
  query: string;
  isBrowseMode: boolean;
  results: SearchResult[];
  /** Matches ignoring active state/status filters. */
  allMatches: SearchResult[];
  hiddenByFiltersCount: number;
  facetCounts: FacetCounts;
  suggestions: DidYouMeanSuggestion[];
}

export interface DecodedCIN {
  listingCode: string;
  listingLabel: string;
  industryCode: string;
  stateCode: string;
  stateName: string;
  year: string;
  entityTypeCode: string;
  entityTypeLabel: string;
  registrationNumber: string;
  isValid: boolean;
}
