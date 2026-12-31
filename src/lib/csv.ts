import { Company, CompanyStatus, IndianState, STATES, STATUSES } from './types';

const VALID_STATES = new Set<string>(STATES);
const VALID_STATUSES = new Set<string>(STATUSES);

/**
 * RFC 4180-compatible CSV parser handling quoted fields, escaped quotes,
 * embedded commas, and LF / CRLF line endings.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else if (ch === '\n') {
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
  }

  return rows;
}

export function parseCompaniesCsv(csvText: string): Company[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = (name: string): number => header.indexOf(name);

  const idxNumber = colIndex('company_number');
  const idxName = colIndex('name');
  const idxOldName = colIndex('old_name');
  const idxState = colIndex('state');
  const idxIncorporated = colIndex('incorporated');
  const idxStatus = colIndex('status');
  const idxCapital = colIndex('paid_up_capital_inr');

  if (
    idxNumber < 0 ||
    idxName < 0 ||
    idxOldName < 0 ||
    idxState < 0 ||
    idxIncorporated < 0 ||
    idxStatus < 0 ||
    idxCapital < 0
  ) {
    throw new Error('companies.csv is missing one or more required columns.');
  }

  const companies: Company[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const companyNumber = (row[idxNumber] ?? '').trim();
    const name = (row[idxName] ?? '').trim();
    if (!companyNumber || !name) continue;

    const rawState = (row[idxState] ?? '').trim();
    const rawStatus = (row[idxStatus] ?? '').trim();

    if (!VALID_STATES.has(rawState) || !VALID_STATUSES.has(rawStatus)) {
      continue;
    }

    const parsedCapital = Number((row[idxCapital] ?? '0').trim());

    companies.push({
      company_number: companyNumber,
      name,
      old_name: (row[idxOldName] ?? '').trim(),
      state: rawState as IndianState,
      incorporated: (row[idxIncorporated] ?? '').trim(),
      status: rawStatus as CompanyStatus,
      paid_up_capital_inr: Number.isFinite(parsedCapital) ? parsedCapital : 0,
    });
  }

  return companies;
}
