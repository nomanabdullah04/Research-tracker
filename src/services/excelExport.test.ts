import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { buildReviewWorkbook, SUMMARY_HEADERS } from './excelExport';
import { createEmptyPaper, SHEET_HEADERS } from '../types/paper';

describe('excelExport', () => {
  it('builds a workbook with Summary and All Data sheets and forces raw text cells', () => {
    const p1 = createEmptyPaper({
      id: 'P-1',
      title: '=HYPERLINK("https://evil.example","BanglaBERT")',
      year: '2022',
      analysisMethods: 'ELECTRA pretraining',
      dataSourcesCollection: 'Bangla2B+',
      findings: '+6% accuracy',
      researchGap: 'বাংলা আঞ্চলিক ভাষার ডেটাসেট নেই',
      decision: 'Yes',
    });
    const p2 = createEmptyPaper({
      id: 'P-2',
      title: 'Second Paper',
      year: '2024',
      decision: 'No',
    });

    const wb = buildReviewWorkbook([p1], [p1, p2]);
    expect(wb.SheetNames).toEqual(['Summary', 'All Data']);

    const summaryRows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets.Summary, { header: 1 });
    expect(summaryRows[0]).toEqual([...SUMMARY_HEADERS]);
    expect(summaryRows).toHaveLength(2);
    expect(summaryRows[1][0]).toBe('=HYPERLINK("https://evil.example","BanglaBERT")');
    expect(summaryRows[1][5]).toBe('বাংলা আঞ্চলিক ভাষার ডেটাসেট নেই');

    const titleCell = wb.Sheets.Summary.A2;
    expect(titleCell.t).toBe('s');
    expect(titleCell.f).toBeUndefined();
    const findingsCell = wb.Sheets.Summary.E2;
    expect(findingsCell.t).toBe('s');
    expect(findingsCell.f).toBeUndefined();

    const allRows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets['All Data'], { header: 1 });
    expect(allRows[0]).toEqual([...SHEET_HEADERS]);
    expect(allRows).toHaveLength(3); // header + 2 papers
  });
});
