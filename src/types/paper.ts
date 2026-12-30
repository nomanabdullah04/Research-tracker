export const DECISIONS = ['Not decided', 'Yes', 'Maybe', 'No'] as const;
export type Decision = (typeof DECISIONS)[number];

export const SHEET_HEADERS = [
  'ID',
  'Date added',
  'Title',
  'Authors',
  'Year',
  'Journal',
  'Link/DOI',
  'PDF link',
  'Research problem',
  'Previous findings',
  'Theories/hypothesis',
  'Data sources/collection',
  'Analysis/methods',
  'Findings',
  'Future research',
  'Limitations',
  'Research gap',
  'My idea',
  'Work on it?',
] as const;

export interface Paper {
  id: string;
  dateAdded: string;
  title: string;
  authors: string;
  year: string;
  journal: string;
  linkDoi: string;
  pdfLink: string;
  researchProblem: string;
  previousFindings: string;
  theoriesHypothesis: string;
  dataSourcesCollection: string;
  analysisMethods: string;
  findings: string;
  futureResearch: string;
  limitations: string;
  researchGap: string;
  myIdea: string;
  decision: Decision;
}

export type PaperFieldKey = keyof Paper;

export function normalizeDecision(raw: unknown): Decision {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === 'yes' || value === 'y' || value === 'হ্যাঁ') return 'Yes';
  if (value === 'maybe' || value === 'm' || value === 'হতে পারে') return 'Maybe';
  if (value === 'no' || value === 'n' || value === 'না') return 'No';
  return 'Not decided';
}

export function generatePaperId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `P-${y}${m}${d}-${rand}`;
}

export function todayLocalDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIsoDate(): string {
  return todayLocalDate();
}

export function createEmptyPaper(overrides?: Partial<Paper>): Paper {
  return {
    id: generatePaperId(),
    dateAdded: todayIsoDate(),
    title: '',
    authors: '',
    year: '',
    journal: '',
    linkDoi: '',
    pdfLink: '',
    researchProblem: '',
    previousFindings: '',
    theoriesHypothesis: '',
    dataSourcesCollection: '',
    analysisMethods: '',
    findings: '',
    futureResearch: '',
    limitations: '',
    researchGap: '',
    myIdea: '',
    decision: 'Not decided',
    ...overrides,
  };
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

export function paperToRow(paper: Paper): string[] {
  return [
    asText(paper.id),
    asText(paper.dateAdded),
    asText(paper.title),
    asText(paper.authors),
    asText(paper.year),
    asText(paper.journal),
    asText(paper.linkDoi),
    asText(paper.pdfLink),
    asText(paper.researchProblem),
    asText(paper.previousFindings),
    asText(paper.theoriesHypothesis),
    asText(paper.dataSourcesCollection),
    asText(paper.analysisMethods),
    asText(paper.findings),
    asText(paper.futureResearch),
    asText(paper.limitations),
    asText(paper.researchGap),
    asText(paper.myIdea),
    asText(paper.decision),
  ];
}

export function rowToPaper(row: unknown[]): Paper {
  const cell = (idx: number) => asText(row[idx]);
  return {
    id: cell(0).trim() || generatePaperId(),
    dateAdded: cell(1).trim(),
    title: cell(2),
    authors: cell(3),
    year: cell(4).trim(),
    journal: cell(5),
    linkDoi: cell(6),
    pdfLink: cell(7),
    researchProblem: cell(8),
    previousFindings: cell(9),
    theoriesHypothesis: cell(10),
    dataSourcesCollection: cell(11),
    analysisMethods: cell(12),
    findings: cell(13),
    futureResearch: cell(14),
    limitations: cell(15),
    researchGap: cell(16),
    myIdea: cell(17),
    decision: normalizeDecision(cell(18)),
  };
}
