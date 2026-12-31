import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv, parseCsvRows } from './csv';
import { decodeCIN, formatDate, formatIndianCapital } from './format';
import {
  buildDuplicateGroups,
  buildSearchIndex,
  damerauLevenshtein,
  findRelatedCompanies,
  normalizeCoreName,
  normalizeLegalName,
  searchCompanies,
} from './search';
import { Company } from './types';

const csvPath = path.resolve(process.cwd(), 'companies.csv');
const csvText = fs.readFileSync(csvPath, 'utf8');
const companies = parseCompaniesCsv(csvText);
const index = buildSearchIndex(companies);

describe('CSV parsing', () => {
  it('loads all 600 fictional companies from companies.csv', () => {
    expect(companies).toHaveLength(600);
    expect(companies[0].company_number).toBe('U63241UP2023PTC100000');
  });

  it('handles quoted commas, escaped quotes and CRLF line endings', () => {
    const rows = parseCsvRows('a,b,c\r\n"hello, world","say ""hi""",42\r\n');
    expect(rows).toEqual([
      ['a', 'b', 'c'],
      ['hello, world', 'say "hi"', '42'],
    ]);
  });
});

describe('Formatting & CIN decoder', () => {
  it('formats Indian paid-up capital in lakh and crore', () => {
    expect(formatIndianCapital(600000)).toBe('₹6 lakh');
    expect(formatIndianCapital(1500000)).toBe('₹15 lakh');
    expect(formatIndianCapital(42900000)).toBe('₹4.29 cr');
    expect(formatIndianCapital(42900000, { verbose: true })).toBe('₹4.29 crore');
    expect(formatIndianCapital(50000)).toBe('₹50,000');
  });

  it('formats ISO dates without shifting day', () => {
    expect(formatDate('1997-10-23')).toBe('23 Oct 1997');
    expect(formatDate('1988-03-18')).toBe('18 Mar 1988');
  });

  it('decodes CIN components accurately', () => {
    const decoded = decodeCIN('U16488TG1997PTC100685');
    expect(decoded.isValid).toBe(true);
    expect(decoded.listingCode).toBe('U');
    expect(decoded.listingLabel).toBe('Unlisted');
    expect(decoded.industryCode).toBe('16488');
    expect(decoded.stateCode).toBe('TG');
    expect(decoded.stateName).toBe('Telangana');
    expect(decoded.year).toBe('1997');
    expect(decoded.entityTypeCode).toBe('PTC');
    expect(decoded.entityTypeLabel).toBe('Private Limited Company');
    expect(decoded.registrationNumber).toBe('100685');
  });
});

describe('Normalisation & distance', () => {
  it('normalises case, punctuation, brackets, extra spaces and Pvt/Ltd', () => {
    expect(normalizeLegalName('Everline Foods Pvt. Ltd.')).toBe(
      normalizeLegalName('  everline  FOODS Private   Limited '),
    );
    expect(normalizeCoreName('Girnar Infra (India) Limited')).toBe(
      'girnar infra',
    );
    expect(normalizeCoreName('Bluepeak Infra India Private Limited')).toBe(
      'bluepeak infra',
    );
  });

  it('computes restricted Damerau-Levenshtein with adjacent transposition cost 1', () => {
    expect(damerauLevenshtein('U16488TG1997PTC100658', 'U16488TG1997PTC100685')).toBe(1);
    expect(damerauLevenshtein('blupeak', 'bluepeak')).toBe(1);
    expect(damerauLevenshtein('bulepeak', 'bluepeak')).toBe(1);
    expect(damerauLevenshtein('bluepeakk', 'bluepeak')).toBe(1);
  });
});

describe('Acceptance tests', () => {
  it('finds Bluepeak Infra companies for "Blupeak Infra"', () => {
    const res = searchCompanies(index, 'Blupeak Infra');
    expect(res.results.length).toBeGreaterThanOrEqual(3);
    const names = res.results.slice(0, 3).map((r) => r.company.name);
    expect(names).toContain('Bluepeak Infra India Limited');
    expect(names).toContain('Bluepeak Infra India Private Limited');
    expect(names).toContain('Bluepeak Infra Private Limited');
    expect(res.results[0].tier).toBe('close-spelling');
    expect(res.results[0].matchLabel).toBe('Close spelling');
  });

  it('finds Quillon Agro India as an old-name match for "Everline Foods Pvt Ltd"', () => {
    const res = searchCompanies(index, 'Everline Foods Pvt Ltd');
    const quillon = res.results.find(
      (r) => r.company.company_number === 'U91543WB1991PTC100411',
    );
    expect(quillon).toBeDefined();
    expect(quillon!.tier).toBe('exact-old-name');
    expect(quillon!.matchField).toBe('old-name');
    expect(quillon!.matchLabel).toBe('Old name: Everline Foods Pvt Ltd');
    expect(quillon!.matchedRanges.oldName.length).toBeGreaterThan(0);
    // Display name stays verbatim as registered.
    expect(quillon!.company.name).toBe('Quillon Agro India Private Limited');
    // Legal endings do not drag unrelated "Foods Private Limited" companies in.
    expect(
      res.results.every(
        (r) =>
          r.company.name.toLowerCase().includes('everline') ||
          r.company.old_name.toLowerCase().includes('everline'),
      ),
    ).toBe(true);
  });

  it('returns Manthan Logistics first for lowercase exact CIN "u16488tg1997ptc100685"', () => {
    const res = searchCompanies(index, 'u16488tg1997ptc100685');
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].company.company_number).toBe('U16488TG1997PTC100685');
    expect(res.results[0].company.name).toBe('Manthan Logistics Private Limited');
    expect(res.results[0].tier).toBe('exact-number');
    expect(res.results[0].isSuggestion).toBe(false);
    expect(res.results[0].matchLabel).toBe('Company number');
  });

  it('suggests Manthan Logistics for swapped-digit CIN "U16488TG1997PTC100658"', () => {
    const res = searchCompanies(index, 'U16488TG1997PTC100658');
    expect(res.results.length).toBeGreaterThan(0);
    const first = res.results[0];
    expect(first.company.company_number).toBe('U16488TG1997PTC100685');
    expect(first.isSuggestion).toBe(true);
    expect(first.tier).toBe('close-spelling');
    expect(first.matchLabel.toLowerCase()).toContain('suggested');
    expect(first.matchLabel.toLowerCase()).not.toContain('exact');
    expect(first.numberDiffIndices).toEqual([19, 20]);
  });

  it('returns no results with suggestions for "qzxvbn"', () => {
    const res = searchCompanies(index, 'qzxvbn');
    expect(res.results).toHaveLength(0);
    expect(res.allMatches).toHaveLength(0);
    expect(res.hiddenByFiltersCount).toBe(0);
    expect(res.suggestions.length).toBeGreaterThan(0);
  });

  it('suggests the closest CIN when two digits are mistyped', () => {
    const res = searchCompanies(index, 'U16488TG1997PTC100659');
    expect(res.results).toHaveLength(0);
    expect(res.suggestions[0]?.label).toBe('U16488TG1997PTC100685');
  });

  it('reports hidden match count when filters exclude all matches', () => {
    const res = searchCompanies(index, 'Everline Foods Pvt Ltd', {
      states: ['Kerala'],
      statuses: [],
    });
    expect(res.results).toHaveLength(0);
    expect(res.allMatches.length).toBeGreaterThan(0);
    expect(res.hiddenByFiltersCount).toBe(res.allMatches.length);
  });
});

describe('Forgiving search rules', () => {
  it('handles spaces in CIN and partial CIN queries', () => {
    const spaced = searchCompanies(index, 'u16488 tg1997 ptc 100685');
    expect(spaced.results[0].company.company_number).toBe('U16488TG1997PTC100685');
    expect(spaced.results[0].tier).toBe('exact-number');

    const partial = searchCompanies(index, '100685');
    expect(partial.results.some((r) => r.company.company_number === 'U16488TG1997PTC100685')).toBe(true);
    expect(partial.results[0].matchLabel).toBe('Company number');
  });

  it('matches partial words, reordered words and merged/split words', () => {
    const reordered = searchCompanies(index, 'Infra Bluepeak');
    expect(reordered.results.length).toBeGreaterThanOrEqual(3);

    const partialWords = searchCompanies(index, 'bluep inf');
    expect(partialWords.results.some((r) => r.company.name.includes('Bluepeak Infra'))).toBe(true);

    const splitWord = searchCompanies(index, 'Blue Peak Infra');
    expect(splitWord.results.some((r) => r.company.name.includes('Bluepeak Infra'))).toBe(true);
  });

  it('uses prefix-only matching for very short queries (1-2 chars)', () => {
    const shortRes = searchCompanies(index, 'bl');
    expect(shortRes.results.length).toBeGreaterThan(0);
    for (const r of shortRes.results) {
      const hasWordPrefix =
        r.company.name
          .toLowerCase()
          .split(/\W+/)
          .some((w) => w.startsWith('bl')) ||
        r.company.old_name
          .toLowerCase()
          .split(/\W+/)
          .some((w) => w.startsWith('bl'));
      expect(hasWordPrefix).toBe(true);
    }
  });

  it('enforces exact ranking tier order and Active-first tie breaking', () => {
    const synthetic: Company[] = [
      {
        company_number: 'U00001MH2020PTC000001',
        name: 'Auralis Foods Private Limited',
        old_name: '',
        state: 'Maharashtra',
        incorporated: '2020-01-01',
        status: 'Strike Off',
        paid_up_capital_inr: 1000000,
      },
      {
        company_number: 'U00002KA2021PTC000002',
        name: 'Auralis Foods Private Limited',
        old_name: '',
        state: 'Karnataka',
        incorporated: '2021-01-01',
        status: 'Active',
        paid_up_capital_inr: 1000000,
      },
      {
        company_number: 'U00003DL2019PTC000003',
        name: 'Zenith Labs Private Limited',
        old_name: 'Auralis Foods Pvt Ltd',
        state: 'Delhi',
        incorporated: '2019-01-01',
        status: 'Active',
        paid_up_capital_inr: 1000000,
      },
      {
        company_number: 'U00004GJ2018PTC000004',
        name: 'Auralis Foods Exports Private Limited',
        old_name: '',
        state: 'Gujarat',
        incorporated: '2018-01-01',
        status: 'Active',
        paid_up_capital_inr: 1000000,
      },
      {
        company_number: 'U00005TN2017PTC000005',
        name: 'Auraliz Foods Private Limited',
        old_name: '',
        state: 'Tamil Nadu',
        incorporated: '2017-01-01',
        status: 'Active',
        paid_up_capital_inr: 1000000,
      },
    ];

    const sIndex = buildSearchIndex(synthetic);
    const res = searchCompanies(sIndex, 'Auralis Foods Private Limited');
    expect(res.results.map((r) => r.company.company_number)).toEqual([
      'U00002KA2021PTC000002', // exact current name, Active first
      'U00001MH2020PTC000001', // exact current name, Strike Off second
      'U00003DL2019PTC000003', // exact old name
      'U00004GJ2018PTC000004', // prefix / all words
      'U00005TN2017PTC000005', // close spelling
    ]);
  });

  it('supports browse mode with empty query and computes disjunctive facet counts', () => {
    const browse = searchCompanies(index, '', {
      states: ['Telangana'],
      statuses: ['Active'],
    });
    expect(browse.isBrowseMode).toBe(true);
    expect(browse.results.every((r) => r.company.state === 'Telangana' && r.company.status === 'Active')).toBe(true);
    // Disjunctive facet counts: state counts reflect status=Active across ALL states.
    const totalActive = companies.filter((c) => c.status === 'Active').length;
    const sumStateCounts = Object.values(browse.facetCounts.states).reduce((a, b) => a + b, 0);
    expect(sumStateCounts).toBe(totalActive);
  });

  it('groups duplicate normalised names and links old-name cross-references', () => {
    const groups = buildDuplicateGroups(index);
    const manthan = companies.find(
      (c) => c.company_number === 'U16488TG1997PTC100685',
    )!;
    const dupGroup = groups.get(normalizeLegalName(manthan.name)) ?? [];
    expect(dupGroup.length).toBeGreaterThanOrEqual(2);

    const related = findRelatedCompanies(index, manthan);
    expect(related.exactNameMatches.length).toBeGreaterThanOrEqual(1);
    expect(related.oldNameLinks.length).toBeGreaterThanOrEqual(1);
  });
});
