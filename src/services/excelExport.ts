import * as XLSX from 'xlsx';
import { Paper, paperToRow, SHEET_HEADERS } from '../types/paper';

export const SUMMARY_HEADERS = [
  'Title',
  'Year',
  'Analysis/methods',
  'Data sources/collection',
  'Findings',
  'Research gap',
  'Work on it?',
] as const;

export function paperToSummaryRow(paper: Paper): string[] {
  return [
    String(paper.title ?? ''),
    String(paper.year ?? ''),
    String(paper.analysisMethods ?? ''),
    String(paper.dataSourcesCollection ?? ''),
    String(paper.findings ?? ''),
    String(paper.researchGap ?? ''),
    String(paper.decision ?? 'Not decided'),
  ];
}

function buildRawTextSheet(headers: readonly string[], rows: string[][]): XLSX.WorkSheet {
  const aoa: string[][] = [[...headers], ...rows];
  const sheet = XLSX.utils.aoa_to_sheet(aoa);

  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
  for (let r = range.s.r; r <= range.e.r; r += 1) {
    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[addr];
      if (!cell) continue;
      cell.t = 's';
      cell.v = String(aoa[r]?.[c] ?? '');
      delete cell.f;
    }
  }

  return sheet;
}

export function buildReviewWorkbook(
  summaryPapers: Paper[],
  allPapers: Paper[],
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const summarySheet = buildRawTextSheet(
    SUMMARY_HEADERS,
    summaryPapers.map((p) => paperToSummaryRow(p)),
  );
  summarySheet['!cols'] = [
    { wch: 36 }, // Title
    { wch: 8 }, // Year
    { wch: 32 }, // Methods
    { wch: 30 }, // Data
    { wch: 36 }, // Findings
    { wch: 36 }, // Research gap
    { wch: 14 }, // Work on it?
  ];

  const allDataSheet = buildRawTextSheet(
    SHEET_HEADERS,
    allPapers.map((p) => paperToRow(p)),
  );
  allDataSheet['!cols'] = SHEET_HEADERS.map((header) => {
    if (header === 'ID' || header === 'Date added' || header === 'Year') return { wch: 14 };
    if (header === 'Work on it?') return { wch: 14 };
    if (header === 'Title' || header === 'Research gap' || header === 'Findings') {
      return { wch: 36 };
    }
    return { wch: 28 };
  });

  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
  XLSX.utils.book_append_sheet(wb, allDataSheet, 'All Data');

  return wb;
}

export function downloadPapersExcel(
  summaryPapers: Paper[],
  allPapers: Paper[],
  filenamePrefix = 'literature-review-summary',
): string {
  const wb = buildReviewWorkbook(summaryPapers, allPapers);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `${filenamePrefix}-${dateStamp}.xlsx`;
  XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  return filename;
}
