import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer, Search } from 'lucide-react';
import { Paper } from '../types/paper';
import { downloadPapersExcel } from '../services/excelExport';

export type SummaryFilter = 'ALL' | 'YES_MAYBE' | 'Yes' | 'Maybe' | 'Not decided' | 'No';

interface SummaryScreenProps {
  papers: Paper[];
  mode: 'google' | 'preview';
  onOpenPaper: (paper: Paper) => void;
}

const FILTER_OPTIONS: Array<{ value: SummaryFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'YES_MAYBE', label: 'Yes & Maybe' },
  { value: 'Yes', label: 'Yes' },
  { value: 'Maybe', label: 'Maybe' },
  { value: 'Not decided', label: 'Not decided' },
  { value: 'No', label: 'No' },
];

export function filterSummaryPapers(
  papers: Paper[],
  filter: SummaryFilter,
  query = '',
): Paper[] {
  const q = query.trim().toLowerCase();
  return papers.filter((paper) => {
    if (filter === 'YES_MAYBE' && paper.decision !== 'Yes' && paper.decision !== 'Maybe') {
      return false;
    }
    if (
      filter !== 'ALL' &&
      filter !== 'YES_MAYBE' &&
      paper.decision !== filter
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      paper.title,
      paper.year,
      paper.authors,
      paper.analysisMethods,
      paper.dataSourcesCollection,
      paper.findings,
      paper.researchGap,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function SummaryScreen({ papers, mode, onOpenPaper }: SummaryScreenProps) {
  const [filter, setFilter] = useState<SummaryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(
    () => filterSummaryPapers(papers, filter, searchQuery),
    [papers, filter, searchQuery],
  );

  const countFor = (f: SummaryFilter) => filterSummaryPapers(papers, f).length;

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadExcel = () => {
    const prefix =
      mode === 'preview' ? 'sample-literature-review' : 'literature-review-tracker';
    downloadPapersExcel(filtered, papers, prefix);
  };

  const filterLabel =
    FILTER_OPTIONS.find((opt) => opt.value === filter)?.label ?? 'All';
  const printDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="summary-screen stack-md">
      <div className="print-only print-header">
        <div>
          <h1 className="print-brand">Abdullah Al Noman</h1>
          <p className="print-dept">Computer Science and Engineering, Comilla University</p>
        </div>
        <div className="print-meta">
          <strong>Literature Review Summary</strong>
          <span>
            Filter: {filterLabel} · Papers: {filtered.length} · Printed: {printDate}
            {mode === 'preview' ? ' (Sample Data)' : ''}
          </span>
        </div>
      </div>

      <div className="page-top-bar no-print">
        <div>
          <h2 className="page-heading">Summary table</h2>
          <p className="page-subheading">
            Compare methods, data, findings, and research gaps across your papers.
          </p>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDownloadExcel}
            disabled={papers.length === 0}
          >
            <FileSpreadsheet size={16} aria-hidden="true" />
            Download Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePrintPdf}
            disabled={filtered.length === 0}
          >
            <Printer size={16} aria-hidden="true" />
            Download PDF (A4 Landscape)
          </button>
        </div>
      </div>

      <div className="toolbar-panel no-print">
        <div className="filter-pills" role="group" aria-label="Filter summary by decision">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`pill-btn ${filter === opt.value ? 'is-active' : ''}`}
              onClick={() => setFilter(opt.value)}
            >
              {opt.label}
              <span className="pill-count">{countFor(opt.value)}</span>
            </button>
          ))}
        </div>

        <div className="search-wrap" style={{ minWidth: '200px', maxWidth: '320px' }}>
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter summary text…"
            aria-label="Search summary table"
          />
        </div>
      </div>

      <p className="summary-hint no-print">
        <Download size={14} aria-hidden="true" />
        <span>
          Excel exports two sheets: <strong>Summary</strong> ({filtered.length} shown) and{' '}
          <strong>All Data</strong> ({papers.length} total). For PDF, choose <em>Save as PDF</em>{' '}
          and <em>Landscape</em>.
        </span>
      </p>

      {filtered.length === 0 ? (
        <div className="panel empty-state no-print">
          <p className="empty-title">No papers match this filter</p>
          <p className="muted-copy">
            Try switching to <strong>All</strong> or <strong>Yes &amp; Maybe</strong> to see more
            papers in the summary table.
          </p>
        </div>
      ) : (
        <div className="summary-table-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th className="col-title">Title</th>
                <th className="col-year">Year</th>
                <th>Methods</th>
                <th>Data</th>
                <th>Findings</th>
                <th className="col-gap">Research gap</th>
                <th className="col-decision">Decision</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((paper) => (
                <tr key={paper.id}>
                  <td className="col-title">
                    <button
                      type="button"
                      className="summary-title-btn no-print"
                      onClick={() => onOpenPaper(paper)}
                    >
                      {paper.title || '(Untitled paper)'}
                    </button>
                    <span className="print-only print-title-text">
                      {paper.title || '(Untitled paper)'}
                    </span>
                    {paper.authors && <span className="summary-authors">{paper.authors}</span>}
                  </td>
                  <td className="col-year">{paper.year || '—'}</td>
                  <td>{paper.analysisMethods || '—'}</td>
                  <td>{paper.dataSourcesCollection || '—'}</td>
                  <td>{paper.findings || '—'}</td>
                  <td className="col-gap">{paper.researchGap || '—'}</td>
                  <td className="col-decision">
                    <span
                      className={`decision-badge decision-badge--${
                        paper.decision === 'Yes'
                          ? 'yes'
                          : paper.decision === 'Maybe'
                            ? 'maybe'
                            : paper.decision === 'No'
                              ? 'no'
                              : 'pending'
                      }`}
                    >
                      {paper.decision}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
