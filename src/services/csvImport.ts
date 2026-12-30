import {
  createEmptyPaper,
  generatePaperId,
  normalizeDecision,
  Paper,
  PaperFieldKey,
  todayIsoDate,
} from '../types/paper';

export interface CsvImportResult {
  papers: Paper[];
  matchedColumns: Array<{ header: string; field: PaperFieldKey }>;
  unmatchedHeaders: string[];
  skippedEmptyRows: number;
}

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[_/\\-]+/g, ' ')
    .replace(/[?():.,]+/g, '')
    .replace(/\s+/g, ' ');
}

const HEADER_ALIASES: Array<{ field: PaperFieldKey; names: string[] }> = [
  { field: 'id', names: ['id', 'paper id', 'ref id', 'code'] },
  { field: 'dateAdded', names: ['date added', 'date', 'added', 'added date', 'created', 'timestamp'] },
  { field: 'title', names: ['title', 'paper title', 'article title', 'name'] },
  { field: 'authors', names: ['authors', 'author', 'author s', 'writers'] },
  { field: 'year', names: ['year', 'pub year', 'publication year'] },
  { field: 'journal', names: ['journal', 'venue', 'conference', 'journal conference', 'publisher', 'source'] },
  { field: 'linkDoi', names: ['link doi', 'link', 'doi', 'url', 'paper link', 'paper url', 'doi link'] },
  { field: 'pdfLink', names: ['pdf link', 'pdf', 'pdf url', 'drive pdf', 'file link'] },
  { field: 'researchProblem', names: ['research problem', 'problem', 'problem statement'] },
  { field: 'previousFindings', names: ['previous findings', 'prior findings', 'literature', 'background', 'existing findings'] },
  { field: 'theoriesHypothesis', names: ['theories hypothesis', 'theory hypothesis', 'theories', 'theory', 'hypothesis', 'hypotheses', 'framework'] },
  { field: 'dataSourcesCollection', names: ['data sources collection', 'data sources', 'data source', 'data collection', 'data', 'dataset', 'datasets', 'sample'] },
  { field: 'analysisMethods', names: ['analysis methods', 'methods', 'method', 'methodology', 'analysis', 'technique', 'techniques', 'model', 'models'] },
  { field: 'findings', names: ['findings', 'key findings', 'results', 'outcomes', 'main findings'] },
  { field: 'futureResearch', names: ['future research', 'future work', 'future direction', 'future directions'] },
  { field: 'limitations', names: ['limitations', 'limitation', 'weaknesses'] },
  { field: 'researchGap', names: ['research gap', 'gap', 'gaps'] },
  { field: 'myIdea', names: ['my idea', 'idea', 'ideas', 'my notes', 'notes', 'comment', 'comments'] },
  { field: 'decision', names: ['work on it', 'decision', 'status', 'include', 'selected', 'priority'] },
];

export function matchHeaderToField(header: string): PaperFieldKey | null {
  const norm = normalizeHeader(header);
  if (!norm) return null;
  for (const entry of HEADER_ALIASES) {
    if (entry.names.includes(norm)) {
      return entry.field;
    }
  }
  return null;
}

export function parseCsvRows(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

export function importPapersFromCsv(csvText: string): CsvImportResult {
  const allRows = parseCsvRows(csvText);
  if (allRows.length === 0) {
    return {
      papers: [],
      matchedColumns: [],
      unmatchedHeaders: [],
      skippedEmptyRows: 0,
    };
  }

  const headers = allRows[0];
  const columnMap: Array<PaperFieldKey | null> = [];
  const matchedColumns: Array<{ header: string; field: PaperFieldKey }> = [];
  const unmatchedHeaders: string[] = [];
  const seenFields = new Set<PaperFieldKey>();

  for (const rawHeader of headers) {
    const trimmed = rawHeader.replace(/^\uFEFF/, '').trim();
    const matched = matchHeaderToField(trimmed);
    if (matched && !seenFields.has(matched)) {
      columnMap.push(matched);
      matchedColumns.push({ header: trimmed, field: matched });
      seenFields.add(matched);
    } else {
      columnMap.push(null);
      if (trimmed) {
        unmatchedHeaders.push(trimmed);
      }
    }
  }

  const papers: Paper[] = [];
  let skippedEmptyRows = 0;

  for (let r = 1; r < allRows.length; r += 1) {
    const rawRow = allRows[r];
    const hasData = rawRow.some((value) => String(value ?? '').trim().length > 0);
    if (!hasData) {
      skippedEmptyRows += 1;
      continue;
    }

    const paper = createEmptyPaper({
      id: generatePaperId(),
      dateAdded: todayIsoDate(),
    });

    for (let c = 0; c < columnMap.length; c += 1) {
      const field = columnMap[c];
      if (!field) continue;
      const value = String(rawRow[c] ?? '');
      if (field === 'decision') {
        paper.decision = normalizeDecision(value);
      } else if (field === 'id') {
        if (value.trim()) paper.id = value.trim();
      } else if (field === 'dateAdded') {
        if (value.trim()) paper.dateAdded = value.trim();
      } else if (field === 'year') {
        paper.year = value.trim();
      } else {
        paper[field] = value;
      }
    }

    papers.push(paper);
  }

  return {
    papers,
    matchedColumns,
    unmatchedHeaders,
    skippedEmptyRows,
  };
}
