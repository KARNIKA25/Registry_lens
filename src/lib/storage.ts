import { CompanyStatus, IndianState } from './types';

export type ThemeMode = 'dark' | 'light';

const KEYS = {
  recent: 'registry-lens:recent-cins',
  theme: 'registry-lens:theme',
  pinned: 'registry-lens:pinned-cins',
} as const;

const MAX_RECENT = 8;

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadTheme(): ThemeMode {
  if (!canUseStorage()) return 'dark';
  try {
    const val = window.localStorage.getItem(KEYS.theme);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function loadRecentCins(): string[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.recent);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string').slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

export function pushRecentCin(existing: string[], cin: string): string[] {
  const updated = [cin, ...existing.filter((item) => item !== cin)].slice(
    0,
    MAX_RECENT,
  );
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(KEYS.recent, JSON.stringify(updated));
    } catch {
      // Ignore storage errors.
    }
  }
  return updated;
}

export function clearRecentCins(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(KEYS.recent);
  } catch {
    // Ignore storage errors.
  }
}

export function loadPinnedCins(): string[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.pinned);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string').slice(0, 3)
      : [];
  } catch {
    return [];
  }
}

export function savePinnedCins(cins: string[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(KEYS.pinned, JSON.stringify(cins.slice(0, 3)));
  } catch {
    // Ignore storage errors.
  }
}

export function isIndianState(value: string, states: readonly IndianState[]): value is IndianState {
  return states.includes(value as IndianState);
}

export function isCompanyStatus(value: string, statuses: readonly CompanyStatus[]): value is CompanyStatus {
  return statuses.includes(value as CompanyStatus);
}
