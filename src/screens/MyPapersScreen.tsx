import { useMemo, useState } from 'react';
import {
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DECISIONS, Decision, Paper } from '../types/paper';
import { PendingDraft } from '../services/draftStorage';

interface MyPapersScreenProps {
  mode: 'google' | 'preview';
  papers: Paper[];
  pendingDrafts: Record<string, PendingDraft>;
  spreadsheetUrl?: string;
  isLoading: boolean;
  onRefresh?: () => void;
  onAddClick: () => void;
  onOpenPaper: (paper: Paper) => void;
  onEditClick: (paper: Paper) => void;
  onDeleteClick: (paper: Paper) => void;
  onImportCsvClick: () => void;
}

function decisionBadgeClass(decision: Decision): string {
  switch (decision) {
    case 'Yes':
      return 'decision-badge decision-badge--yes';
    case 'Maybe':
      return 'decision-badge decision-badge--maybe';
    case 'No':
      return 'decision-badge decision-badge--no';
    default:
      return 'decision-badge decision-badge--pending';
  }
}

export function MyPapersScreen({
  mode,
  papers,
  pendingDrafts,
  spreadsheetUrl,
  isLoading,
  onRefresh,
  onAddClick,
  onOpenPaper,
  onEditClick,
  onDeleteClick,
  onImportCsvClick,
}: MyPapersScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [decisionFilter, setDecisionFilter] = useState('ALL');

  const years = useMemo(() => {
    const unique = new Set<string>();
    for (const p of papers) {
      if (p.year.trim()) unique.add(p.year.trim());
    }
    return Array.from(unique).sort((a, b) => b.localeCompare(a));
  }, [papers]);

  const stats = useMemo(() => {
    return {
      total: papers.length,
      yes: papers.filter((p) => p.decision === 'Yes').length,
      maybe: papers.filter((p) => p.decision === 'Maybe').length,
      pending: papers.filter((p) => p.decision === 'Not decided').length,
      withPdf: papers.filter((p) => p.pdfLink.trim().length > 0).length,
    };
  }, [papers]);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return papers.filter((p) => {
      if (yearFilter !== 'ALL' && p.year.trim() !== yearFilter) return false;
      if (decisionFilter !== 'ALL' && p.decision !== decisionFilter) return false;
      if (!q) return true;
      const haystack = [
        p.id,
        p.title,
        p.authors,
        p.year,
        p.journal,
        p.researchGap,
        p.analysisMethods,
        p.findings,
        p.myIdea,
        p.researchProblem,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [papers, searchQuery, yearFilter, decisionFilter]);

  const hasActiveFilter = searchQuery.trim() !== '' || yearFilter !== 'ALL' || decisionFilter !== 'ALL';

  return (
    <div className="stack-md">
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">My Papers</h2>
          <p className="page-subheading">
            {mode === 'preview'
              ? 'Exploring sample papers locally — never written to your Google Drive.'
              : 'Synced with your Google Drive folder "Literature Review" and Sheet "Papers".'}
          </p>
        </div>

        <div className="row-wrap">
          {mode === 'google' && spreadsheetUrl && (
            <a
              href={spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              <FileSpreadsheet size={16} aria-hidden="true" />
              Open Sheet
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
          {mode === 'google' && onRefresh && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onImportCsvClick}>
            <Upload size={15} aria-hidden="true" />
            Import CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={onAddClick}>
            <Plus size={16} aria-hidden="true" />
            Add Paper
          </button>
        </div>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-num">{stats.total}</span>
          <span className="stat-label">Total papers</span>
        </div>
        <div className="stat-card stat-card--yes">
          <span className="stat-num">{stats.yes}</span>
          <span className="stat-label">Yes</span>
        </div>
        <div className="stat-card stat-card--maybe">
          <span className="stat-num">{stats.maybe}</span>
          <span className="stat-label">Maybe</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.pending}</span>
          <span className="stat-label">Not decided</span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{stats.withPdf}</span>
          <span className="stat-label">With PDF</span>
        </div>
      </div>

      <div className="toolbar-panel">
        <div className="search-wrap">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, authors, journal, methods, research gap, বাংলা…"
            aria-label="Search papers"
          />
        </div>

        <div className="filter-group">
          <select
            className="select filter-select"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter by year"
          >
            <option value="ALL">All years</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            className="select filter-select"
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            aria-label="Filter by decision"
          >
            <option value="ALL">All decisions</option>
            {DECISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setSearchQuery('');
                setYearFilter('ALL');
                setDecisionFilter('ALL');
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {isLoading && papers.length === 0 && (
        <div className="panel empty-state">
          <RefreshCw size={22} className="spin" aria-hidden="true" />
          <p>Loading your papers from Google Drive…</p>
        </div>
      )}

      {!isLoading && filteredPapers.length === 0 && (
        <div className="panel empty-state">
          <p className="empty-title">
            {papers.length === 0 ? 'No papers yet' : 'No papers match your search or filters'}
          </p>
          <p className="muted-copy">
            {papers.length === 0
              ? 'Click "Add Paper" to create your first entry, or "Import CSV" to bring in notes from your prototype.'
              : 'Try clearing the search query or choosing different Year / Decision filters.'}
          </p>
          {papers.length === 0 && (
            <div className="row-wrap" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={onAddClick}>
                <Plus size={16} aria-hidden="true" />
                Add First Paper
              </button>
              <button type="button" className="btn btn-secondary" onClick={onImportCsvClick}>
                <Upload size={15} aria-hidden="true" />
                Import CSV
              </button>
            </div>
          )}
        </div>
      )}

      {filteredPapers.length > 0 && (
        <div className="paper-list">
          {filteredPapers.map((paper) => {
            const hasDraft = Boolean(pendingDrafts[paper.id]);
            return (
              <article key={paper.id} className="paper-card">
                <div className="paper-card-main">
                  <div className="paper-card-header">
                    <div className="paper-title-group">
                      <h3 className="paper-card-title">
                        <button
                          type="button"
                          className="paper-card-title-btn"
                          onClick={() => onOpenPaper(paper)}
                        >
                          {paper.title || '(Untitled paper)'}
                        </button>
                      </h3>
                      <p className="paper-card-meta">
                        {[paper.authors, paper.year, paper.journal].filter(Boolean).join(' · ') ||
                          `Added ${paper.dateAdded || '—'}`}
                      </p>
                    </div>

                    <div className="row-wrap" style={{ gap: '0.45rem' }}>
                      {hasDraft && (
                        <span className="status-pill status-pill--warn">Local draft</span>
                      )}
                      <span className={decisionBadgeClass(paper.decision)}>{paper.decision}</span>
                    </div>
                  </div>

                  {paper.researchGap && (
                    <div className="paper-gap-snippet">
                      <span className="paper-gap-tag">
                        <Sparkles size={12} aria-hidden="true" />
                        Research gap
                      </span>
                      <p>{paper.researchGap}</p>
                    </div>
                  )}

                  {paper.myIdea && (
                    <p className="paper-idea-snippet">
                      <strong>My idea:</strong> {paper.myIdea}
                    </p>
                  )}

                  <div className="paper-card-footer">
                    <div className="row-wrap" style={{ gap: '0.85rem' }}>
                      <span className="paper-id-chip">{paper.id}</span>
                      {paper.linkDoi && (
                        <a
                          href={paper.linkDoi}
                          target="_blank"
                          rel="noreferrer"
                          className="paper-ext-link"
                        >
                          Link / DOI
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                      {paper.pdfLink && (
                        <a
                          href={paper.pdfLink}
                          target="_blank"
                          rel="noreferrer"
                          className="paper-ext-link"
                        >
                          <FileText size={13} aria-hidden="true" />
                          PDF
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <div className="row-wrap" style={{ gap: '0.45rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenPaper(paper)}
                      >
                        <Network size={14} aria-hidden="true" />
                        Mind Map
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onEditClick(paper)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => onDeleteClick(paper)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
