import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Loader2, Save, Upload, X } from 'lucide-react';
import { Paper } from '../types/paper';
import { saveFormBuffer } from '../services/draftStorage';

interface PaperFormModalProps {
  initialPaper: Paper;
  isNew: boolean;
  isSaving: boolean;
  isPreview: boolean;
  errorMessage: string | null;
  onSave: (paper: Paper) => Promise<void> | void;
  onUploadPdf?: (paper: Paper, file: File) => Promise<string | null>;
  onClose: () => void;
}

export function PaperFormModal({
  initialPaper,
  isNew,
  isSaving,
  isPreview,
  errorMessage,
  onSave,
  onUploadPdf,
  onClose,
}: PaperFormModalProps) {
  const [paper, setPaper] = useState<Paper>(initialPaper);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPaper(initialPaper);
  }, [initialPaper]);

  useEffect(() => {
    if (!isPreview) {
      saveFormBuffer(paper);
    }
  }, [paper, isPreview]);

  const update = <K extends keyof Paper>(key: K, value: Paper[K]) => {
    setPaper((prev) => ({ ...prev, [key]: value }));
    if (key === 'title' && validationError) {
      setValidationError(null);
    }
  };

  const handleModalPdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadPdf) return;
    setIsUploading(true);
    try {
      const link = await onUploadPdf(paper, file);
      if (link) {
        setPaper((prev) => ({ ...prev, pdfLink: link }));
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!paper.title.trim()) {
      setValidationError('Please enter a title before saving.');
      return;
    }
    await onSave({
      ...paper,
      title: paper.title.trim(),
      year: paper.year.trim(),
    });
  };

  const handleCancel = () => {
    if (!isPreview) {
      saveFormBuffer(null);
    }
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-modal-title"
    >
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <h2 id="paper-modal-title" className="modal-title">
            {isNew ? 'Add paper' : 'Edit paper'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={handleCancel}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-body stack-md">
            {(validationError || errorMessage) && (
              <div className="alert alert--err" role="alert">
                <div className="alert-content">
                  <strong>{validationError ? 'Title required' : 'Save failed'}</strong>
                  {validationError || errorMessage}
                </div>
              </div>
            )}

            <div className="form-grid">
              <label className="field field--full">
                <span className="field-label">Title</span>
                <input
                  type="text"
                  className="input"
                  value={paper.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="Enter the paper title"
                  autoFocus
                />
              </label>

              <label className="field field--full">
                <span className="field-label">Authors</span>
                <input
                  type="text"
                  className="input"
                  value={paper.authors}
                  onChange={(e) => update('authors', e.target.value)}
                  placeholder="e.g., A. Rahman, S. Akter"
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
                  placeholder="e.g., IEEE Access, ACL"
                />
              </label>

              <label className="field field--full">
                <span className="field-label">Link or DOI</span>
                <input
                  type="text"
                  className="input"
                  value={paper.linkDoi}
                  onChange={(e) => update('linkDoi', e.target.value)}
                  placeholder="https://doi.org/..."
                />
              </label>

              <label className="field field--full">
                <span className="field-label">PDF</span>
                <div className="pdf-inline-row">
                  <input
                    type="text"
                    className="input"
                    value={paper.pdfLink}
                    onChange={(e) => update('pdfLink', e.target.value)}
                    placeholder={
                      isPreview ? 'Paste a PDF link' : 'Paste a PDF link or upload to Drive'
                    }
                  />
                  {!isPreview && onUploadPdf && (
                    <>
                      <input
                        ref={pdfInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={(e) => void handleModalPdfUpload(e)}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={isUploading}
                        onClick={() => pdfInputRef.current?.click()}
                      >
                        {isUploading ? (
                          <>
                            <Loader2 size={14} className="spin" aria-hidden="true" />
                            Uploading
                          </>
                        ) : (
                          <>
                            <Upload size={14} aria-hidden="true" />
                            Upload
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </label>

              <label className="field field--full">
                <span className="field-label field-label--gap">Research gap</span>
                <textarea
                  className="textarea textarea--gap"
                  rows={3}
                  value={paper.researchGap}
                  onChange={(e) => update('researchGap', e.target.value)}
                  placeholder="What key gap did this paper leave unsolved?"
                />
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              <Save size={15} aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save paper'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
