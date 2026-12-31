import { DecodedCIN, IndianState } from './types';

export const STATE_CODES: Record<IndianState, string> = {
  'Uttar Pradesh': 'UP',
  Delhi: 'DL',
  Gujarat: 'GJ',
  Rajasthan: 'RJ',
  Karnataka: 'KA',
  Maharashtra: 'MH',
  'West Bengal': 'WB',
  'Tamil Nadu': 'TN',
  Kerala: 'KL',
  Telangana: 'TG',
};

export const CODE_TO_STATE: Record<string, IndianState> = Object.fromEntries(
  Object.entries(STATE_CODES).map(([state, code]) => [code, state as IndianState]),
) as Record<string, IndianState>;

const ENTITY_TYPE_LABELS: Record<string, string> = {
  PTC: 'Private Limited Company',
  PLC: 'Public Limited Company',
  FTC: 'Foreign Company',
  OPC: 'One Person Company',
  GAP: 'Association / Section 8',
  ULL: 'Unlimited Liability Company',
};

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function trimDecimal(val: number, maxDecimals: number): string {
  return val
    .toFixed(maxDecimals)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*?)0+$/, '$1');
}

/**
 * Formats an INR amount in compact Indian notation (₹ lakh / ₹ crore).
 */
export function formatIndianCapital(
  amount: number,
  options: { verbose?: boolean } = {},
): string {
  const verbose = options.verbose ?? false;
  if (!Number.isFinite(amount)) return '—';

  if (Math.abs(amount) >= 10_000_000) {
    const crores = amount / 10_000_000;
    const num = trimDecimal(crores, 2);
    return verbose ? `₹${num} crore` : `₹${num} cr`;
  }

  if (Math.abs(amount) >= 100_000) {
    const lakhs = amount / 100_000;
    const num = trimDecimal(lakhs, 2);
    return verbose ? `₹${num} lakh` : `₹${num} lakh`;
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Exact Indian-grouped rupee string, e.g. ₹4,29,00,000.
 */
export function formatExactINR(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats YYYY-MM-DD as "23 Oct 1997" without timezone drift.
 */
export function formatDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const [, year, monthStr, dayStr] = match;
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  const month = MONTH_NAMES[monthIdx];
  if (!month) return isoDate;
  return `${day} ${month} ${year}`;
}

/**
 * Decodes a 21-character Indian Corporate Identification Number (CIN).
 */
export function decodeCIN(cin: string): DecodedCIN {
  const clean = cin.replace(/[\s_-]+/g, '').toUpperCase();
  const match = /^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/.exec(clean);

  if (!match) {
    return {
      listingCode: '',
      listingLabel: 'Unknown',
      industryCode: '',
      stateCode: '',
      stateName: 'Unknown',
      year: '',
      entityTypeCode: '',
      entityTypeLabel: 'Unknown',
      registrationNumber: '',
      isValid: false,
    };
  }

  const [, listingCode, industryCode, stateCode, year, entityTypeCode, registrationNumber] = match;

  return {
    listingCode,
    listingLabel: listingCode === 'L' ? 'Listed' : 'Unlisted',
    industryCode,
    stateCode,
    stateName: CODE_TO_STATE[stateCode] ?? stateCode,
    year,
    entityTypeCode,
    entityTypeLabel: ENTITY_TYPE_LABELS[entityTypeCode] ?? entityTypeCode,
    registrationNumber,
    isValid: true,
  };
}
