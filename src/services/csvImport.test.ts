import { describe, expect, it } from 'vitest';
import { importPapersFromCsv, matchHeaderToField, parseCsvRows } from './csvImport';

describe('csvImport', () => {
  it('parses quoted commas, escaped quotes, newlines, BOM, and Bangla text', () => {
    const csv =
      '\uFEFFTitle,Authors,"Research gap"\r\n' +
      '"Line 1, ""quoted""","A. Noman","বাংলা গ্যাপ\nদ্বিতীয় লাইন"\r\n';
    const rows = parseCsvRows(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(['Title', 'Authors', 'Research gap']);
    expect(rows[1][0]).toBe('Line 1, "quoted"');
    expect(rows[1][1]).toBe('A. Noman');
    expect(rows[1][2]).toBe('বাংলা গ্যাপ\nদ্বিতীয় লাইন');
  });

  it('matches headers case-insensitively and via common aliases', () => {
    expect(matchHeaderToField('WORK ON IT?')).toBe('decision');
    expect(matchHeaderToField('Data Sources / Collection')).toBe('dataSourcesCollection');
    expect(matchHeaderToField('Methods')).toBe('analysisMethods');
    expect(matchHeaderToField('GAP')).toBe('researchGap');
    expect(matchHeaderToField('Unknown Custom Column')).toBeNull();
  });

  it('imports rows, leaves missing fields empty, and preserves formula strings raw', () => {
    const csv = [
      'Title,Year,Gap,Decision,ExtraCol',
      '"=SUM(A1:A2)",2024,"No Bangla dialect data",Yes,ignore me',
      '"Second paper",2025,"",Maybe,skip',
      ',,,,',
    ].join('\n');

    const result = importPapersFromCsv(csv);
    expect(result.papers).toHaveLength(2);
    expect(result.skippedEmptyRows).toBe(1);
    expect(result.unmatchedHeaders).toEqual(['ExtraCol']);
    expect(result.papers[0].title).toBe('=SUM(A1:A2)');
    expect(result.papers[0].year).toBe('2024');
    expect(result.papers[0].researchGap).toBe('No Bangla dialect data');
    expect(result.papers[0].decision).toBe('Yes');
    expect(result.papers[0].authors).toBe('');
    expect(result.papers[0].findings).toBe('');
    expect(result.papers[0].limitations).toBe('');
    expect(result.papers[1].decision).toBe('Maybe');
  });
});
