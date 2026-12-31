import {
  CompanyStatus,
  IndianState,
  SearchFilters,
  STATES,
  STATUSES,
} from './types';

export interface UrlSearchState {
  query: string;
  filters: SearchFilters;
}

const VALID_STATES = new Set<string>(STATES);
const VALID_STATUSES = new Set<string>(STATUSES);

export function readUrlState(): UrlSearchState {
  if (typeof window === 'undefined') {
    return { query: '', filters: { states: [], statuses: [] } };
  }

  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') ?? '';

  const states: IndianState[] = [];
  for (const raw of params.getAll('state')) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (VALID_STATES.has(trimmed) && !states.includes(trimmed as IndianState)) {
        states.push(trimmed as IndianState);
      }
    }
  }

  const statuses: CompanyStatus[] = [];
  for (const raw of params.getAll('status')) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (
        VALID_STATUSES.has(trimmed) &&
        !statuses.includes(trimmed as CompanyStatus)
      ) {
        statuses.push(trimmed as CompanyStatus);
      }
    }
  }

  return { query, filters: { states, statuses } };
}

export function writeUrlState(query: string, filters: SearchFilters): void {
  if (typeof window === 'undefined') return;

  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed) params.set('q', trimmed);
  if (filters.states.length > 0) params.set('state', filters.states.join(','));
  if (filters.statuses.length > 0) {
    params.set('status', filters.statuses.join(','));
  }

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
}
