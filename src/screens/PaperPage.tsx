import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lightbulb,
  Loader2,
  Pencil,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DECISIONS, Decision, Paper } from '../types/paper';
import { SaveStatus } from '../components/AppHeader';

interface AutoTextareaProps {
  id: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  className?: string;
  minRows?: number;
}

function AutoTextarea({
  id,
  value,
  placeholder,
  onChange,
  className = '',
  minRows = 3,
}: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const adjustHeight = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    adjustHeight();
    window.addEventListener('resize', adjustHeight);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(adjustHeight);
      observer.observe(el);
    }
    return () => {
      window.removeEventListener('resize', adjustHeight);
      observer?.disconnect();
    };
  }, [value]);

  return (
    <textarea
      ref={ref}
      id={id}
      rows={minRows}
      className={`mm-textarea ${className}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

interface PaperPageProps {
  paper: Paper;
  mode: 'google' | 'preview';
  saveStatus: SaveStatus;
  hasUnsavedDraft: boolean;
  onChange: (updated: Paper) => void;
  onSaveNow: () => void;
  onUploadPdf: (paper: Paper, file: File) => Promise<string | null>;
  isUploadingPdf: boolean;
  pdfUploadError: string | null;
  onClearPdfError: () => void;
  onBack: () => void;
  onDelete: () => void;
}

const DECISION_DESCRIPTIONS: Record<Decision, string> = {
  'Not decided': 'Needs more reading',
  Yes: 'Strong candidate to pursue',
  Maybe: 'Keep on shortlist',
  No: 'Reference only',
};

export function PaperPage({
  paper,
  mode,
  saveStatus,
  hasUnsavedDraft,
  onChange,
  onSaveNow,
  onUploadPdf,
  isUploadingPdf,
  pdfUploadError,
  onClearPdfError,
  onBack,
  onDelete,
}: PaperPageProps) {
  const [localPdfMessage, setLocalPdfMessage] = useState<string | null>(null);
  const [showMetaEditor, setShowMetaEditor] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const update = <K extends keyof Paper>(field: K, value: Paper[K]) => {
    onChange({ ...paper, [field]: value });
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLocalPdfMessage(null);
    onClearPdfError();
    const link = await onUploadPdf(paper, file);
    if (link) {
      setLocalPdfMessage(`Uploaded "${file.name}" to Google Drive.`);
    }
  };

  return (
    <div className="paper-page">
      <div className="mm-topbar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to My Papers
        </button>

        <div className="row-wrap">
          {mode === 'preview' ? (
            <span className="status-pill status-pill--preview">Sample preview only</span>
          ) : (
            <span
              className={`status-pill ${
                saveStatus === 'saved' && !hasUnsavedDraft
                  ? 'status-pill--ok'
                  : saveStatus === 'failed'
                    ? 'status-pill--err'
                    : 'status-pill--warn'
              }`}
              role="status"
              aria-live="polite"
            >
              {saveStatus === 'saving' && (
                <>
                  <Loader2 size={13} className="spin" aria-hidden="true" />
                  Saving…
                </>
              )}
              {saveStatus === 'failed' && (
                <>
                  <AlertTriangle size={13} aria-hidden="true" />
                  Save failed
                </>
              )}
              {saveStatus !== 'saving' && saveStatus !== 'failed' && hasUnsavedDraft && (
                <>Draft saved locally</>
              )}
              {saveStatus !== 'saving' && saveStatus !== 'failed' && !hasUnsavedDraft && (
                <>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Saved
                </>
              )}
            </span>
          )}

          <button type="button" className="btn btn-danger-outline btn-sm" onClick={onDelete}>
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <div className="mm-slim-bar">
        <div className="mm-slim-info">
          <span className="mm-slim-item">
            <strong>Journal:</strong> {paper.journal || 'Not set'}
          </span>
          <span className="mm-slim-sep" aria-hidden="true">
            ·
          </span>
          <span className="mm-slim-item">
            <strong>Link:</strong>{' '}
            {paper.linkDoi ? (
              <a href={paper.linkDoi} target="_blank" rel="noreferrer" className="paper-ext-link">
                Open DOI
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            ) : (
              'None'
            )}
          </span>
          <span className="mm-slim-sep" aria-hidden="true">
            ·
          </span>
          <span className="mm-slim-item">
            <strong>Date added:</strong> {paper.dateAdded || '—'}
          </span>
        </div>

        <div className="mm-slim-controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowMetaEditor((v) => !v)}
          >
            <Pencil size={13} aria-hidden="true" />
            {showMetaEditor ? 'Hide details' : 'Edit details'}
          </button>

          {paper.pdfLink && (
            <>
              <a
                href={paper.pdfLink}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <FileText size={13} aria-hidden="true" />
                Open PDF
                <ExternalLink size={12} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => update('pdfLink', '')}
                aria-label="Remove PDF link"
              >
                <X size={13} aria-hidden="true" />
                Remove
              </button>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Upload PDF file"
            onChange={(e) => void handleFileSelected(e)}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={mode === 'preview' || isUploadingPdf}
            onClick={() => fileInputRef.current?.click()}
            title={
              mode === 'preview'
                ? 'PDF upload is disabled in sample preview mode'
                : 'Upload PDF to Google Drive'
            }
          >
            {isUploadingPdf ? (
              <>
                <Loader2 size={13} className="spin" aria-hidden="true" />
                Uploading…
              </>
            ) : (
              <>
                <Upload size={13} aria-hidden="true" />
                {paper.pdfLink ? 'Replace PDF' : 'Upload PDF'}
              </>
            )}
          </button>

          {mode === 'google' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onSaveNow}
              disabled={saveStatus === 'saving'}
            >
              <Save size={14} aria-hidden="true" />
              Save now
            </button>
          )}
        </div>
      </div>

      {showMetaEditor && (
        <div className="mm-meta-editor">
          <div className="mm-meta-grid">
            <label className="field field--full">
              <span className="field-label">Authors</span>
              <input
                type="text"
                className="input"
                value={paper.authors}
                onChange={(e) => update('authors', e.target.value)}
                placeholder="e.g., A. Bhattacharjee, T. Hasan"
              />
            </label>
            <label className="field">
              <span className="field-label">Year</span>
              <input
                type="text"
                className="input"
                value={paper.year}
                onChange={(e) => update('year', e.target.value)}
                placeholder="e.g., 2025"
              />
            </label>
            <label className="field">
              <span className="field-label">Journal or conference</span>
              <input
                type="text"
                className="input"
                value={paper.journal}
                onChange={(e) => update('journal', e.target.value)}
                placeholder="e.g., IEEE Access, NAACL"
              />
            </label>
            <label className="field">
              <span className="field-label">Link or DOI</span>
              <input
                type="text"
                className="input"
                value={paper.linkDoi}
                onChange={(e) => update('linkDoi', e.target.value)}
                placeholder="https://doi.org/..."
              />
            </label>
            <label className="field">
              <span className="field-label">PDF link</span>
              <input
                type="text"
                className="input"
                value={paper.pdfLink}
                onChange={(e) => update('pdfLink', e.target.value)}
                placeholder="https://drive.google.com/..."
              />
            </label>
          </div>
        </div>
      )}

      {pdfUploadError && (
        <div className="alert alert--err" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div className="alert-content">
            <strong>PDF upload failed</strong>
            {pdfUploadError}
          </div>
        </div>
      )}

      {!pdfUploadError && localPdfMessage && paper.pdfLink && (
        <div className="alert alert--ok" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div className="alert-content">{localPdfMessage}</div>
        </div>
      )}

      <section className="mindmap-stage" aria-label="Paper mind map">
        <svg
          className="mindmap-lines"
          viewBox="0 0 1000 760"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="500" y1="115" x2="500" y2="660" />
          <line x1="500" y1="310" x2="420" y2="310" />
          <line x1="500" y1="435" x2="420" y2="435" />
          <line x1="500" y1="560" x2="420" y2="560" />
          <line x1="500" y1="310" x2="580" y2="310" />
          <line x1="500" y1="435" x2="580" y2="435" />
          <line x1="500" y1="560" x2="580" y2="560" />
        </svg>

        <div className="mindmap-grid">
          <div className="mm-oval-slot">
            <div className="mm-oval">
              <label htmlFor="mm-title" className="mm-oval-eyebrow">
                Paper title
              </label>
              <AutoTextarea
                id="mm-title"
                className="mm-oval-input"
                minRows={2}
                value={paper.title}
                onChange={(val) => update('title', val)}
                placeholder="Type the paper title here…"
              />
              {(paper.authors || paper.year) && (
                <p className="mm-oval-caption">
                  {[paper.authors, paper.year].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="mm-gap-slot">
            <div className="mm-gap-box">
              <label htmlFor="mm-research-gap" className="mm-gap-label">
                <Sparkles size={16} aria-hidden="true" />
                Research gap
              </label>
              <AutoTextarea
                id="mm-research-gap"
                className="mm-gap-input"
                minRows={2}
                value={paper.researchGap}
                onChange={(val) => update('researchGap', val)}
                placeholder="What key research gap remains unsolved?"
              />
            </div>
          </div>

          <div className="mm-col-left">
            <div className="mm-box">
              <label htmlFor="mm-problem" className="mm-box-label">
                <span className="mm-box-num">1</span>
                Research problem
              </label>
              <AutoTextarea
                id="mm-problem"
                value={paper.researchProblem}
                onChange={(val) => update('researchProblem', val)}
                placeholder="What problem does this paper address?"
              />
            </div>

            <div className="mm-box">
              <label htmlFor="mm-previous" className="mm-box-label">
                <span className="mm-box-num">2</span>
                Previous findings
              </label>
              <AutoTextarea
                id="mm-previous"
                value={paper.previousFindings}
                onChange={(val) => update('previousFindings', val)}
                placeholder="What did earlier studies find?"
              />
            </div>

            <div className="mm-box">
              <label htmlFor="mm-theories" className="mm-box-label">
                <span className="mm-box-num">3</span>
                Theories/hypothesis
              </label>
              <AutoTextarea
                id="mm-theories"
                value={paper.theoriesHypothesis}
                onChange={(val) => update('theoriesHypothesis', val)}
                placeholder="Core theory, framework, or hypothesis…"
              />
            </div>
          </div>

          <div className="mm-col-right">
            <div className="mm-box">
              <label htmlFor="mm-data" className="mm-box-label">
                <span className="mm-box-num">4</span>
                Data sources/collection
              </label>
              <AutoTextarea
                id="mm-data"
                value={paper.dataSourcesCollection}
                onChange={(val) => update('dataSourcesCollection', val)}
                placeholder="Datasets, sample size, collection method…"
              />
            </div>

            <div className="mm-box">
              <label htmlFor="mm-methods" className="mm-box-label">
                <span className="mm-box-num">5</span>
                Analysis/methods
              </label>
              <AutoTextarea
                id="mm-methods"
                value={paper.analysisMethods}
                onChange={(val) => update('analysisMethods', val)}
                placeholder="Models, algorithms, statistical tests…"
              />
            </div>

            <div className="mm-box">
              <label htmlFor="mm-findings" className="mm-box-label">
                <span className="mm-box-num">6</span>
                Findings
              </label>
              <AutoTextarea
                id="mm-findings"
                value={paper.findings}
                onChange={(val) => update('findings', val)}
                placeholder="Main results and key metrics…"
              />
            </div>
          </div>

          <div className="mm-future-slot">
            <div className="mm-box">
              <label htmlFor="mm-future" className="mm-box-label">
                <span className="mm-box-num">7</span>
                Future research
              </label>
              <AutoTextarea
                id="mm-future"
                value={paper.futureResearch}
                onChange={(val) => update('futureResearch', val)}
                placeholder="Next steps suggested by the authors…"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mm-below-section" aria-label="Limitations, my idea, and decision">
        <div className="mm-below-card">
          <label htmlFor="mm-limitations" className="mm-below-label">
            <ShieldAlert size={16} aria-hidden="true" />
            Limitations
          </label>
          <AutoTextarea
            id="mm-limitations"
            value={paper.limitations}
            onChange={(val) => update('limitations', val)}
            placeholder="Weaknesses, constraints, dataset bias, or threats to validity…"
          />
        </div>

        <div className="mm-below-card">
          <label htmlFor="mm-my-idea" className="mm-below-label">
            <Lightbulb size={16} aria-hidden="true" />
            My idea
          </label>
          <AutoTextarea
            id="mm-my-idea"
            value={paper.myIdea}
            onChange={(val) => update('myIdea', val)}
            placeholder="Your own research direction or extension inspired by this paper…"
          />
        </div>

        <div className="mm-below-card mm-decision-card">
          <div className="mm-below-label">Work on it?</div>
          <div className="decision-picker" role="radiogroup" aria-label="Work on it?">
            {DECISIONS.map((option) => {
              const selected = paper.decision === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`decision-option decision-option--${option
                    .toLowerCase()
                    .replace(/\s+/g, '-')} ${selected ? 'is-selected' : ''}`}
                  onClick={() => update('decision', option)}
                >
                  <span className="decision-option-title">{option}</span>
                  <span className="decision-option-desc">{DECISION_DESCRIPTIONS[option]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
