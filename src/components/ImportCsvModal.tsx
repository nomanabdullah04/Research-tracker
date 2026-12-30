import { ChangeEvent, useState } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { CsvImportResult, importPapersFromCsv } from '../services/csvImport';
import { Paper } from '../types/paper';

interface ImportCsvModalProps {
  isImporting: boolean;
  isPreview: boolean;
  onImport: (papers: Paper[]) => Promise<void> | void;
  onClose: () => void;
}

export function ImportCsvModal({
  isImporting,
  isPreview,
  onImport,
  onClose,
}: ImportCsvModalProps) {
  const [fileName, setFileName] = useState<string>('');
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    try {
      const text = await file.text();
      const parsed = importPapersFromCsv(text);
      if (parsed.matchedColumns.length === 0) {
        setError(
          'No matching column headers found. Include headers such as Title, Authors, Year, Research gap, Findings, etc.',
        );
        return;
      }
      if (parsed.papers.length === 0) {
        setError('The CSV file has headers, but no data rows to import.');
        return;
      }
      setResult(parsed);
    } catch {
      setError('Could not read that CSV file. Please export it as UTF-8 CSV and try again.');
    }
  };

  const handleConfirmImport = async () => {
    if (!result || result.papers.length === 0) return;
    await onImport(result.papers);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <div>
            <h2 id="csv-modal-title" className="modal-title" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <FileSpreadsheet size={20} aria-hidden="true" />
              Import CSV
            </h2>
            <p className="modal-subtitle">
              Matches columns by header name and leaves missing fields empty.
              {isPreview ? ' Imported into sample preview only.' : ''}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close CSV import modal">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body stack-md">
          <label className="csv-dropzone">
            <Upload size={22} aria-hidden="true" />
            <span>
              {fileName ? (
                <>
                  Selected: <strong>{fileName}</strong> (click to choose another)
                </>
              ) : (
                'Choose a .csv file exported from your prototype'
              )}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>

          {error && (
            <div className="alert alert--err" role="alert">
              <div className="alert-content">
                <strong>CSV Import issue</strong>
                {error}
              </div>
            </div>
          )}

          {result && (
            <div className="stack-sm">
              <div className="csv-summary-grid">
                <div className="info-tile">
                  <div className="info-label">Rows ready to import</div>
                  <div className="info-value">{result.papers.length} paper(s)</div>
                </div>
                <div className="info-tile">
                  <div className="info-label">Matched columns</div>
                  <div className="info-value">
                    {result.matchedColumns.map((m) => m.header).join(', ')}
                  </div>
                </div>
                {result.unmatchedHeaders.length > 0 && (
                  <div className="info-tile">
                    <div className="info-label">Ignored unknown headers</div>
                    <div className="info-value info-value--warn">
                      {result.unmatchedHeaders.join(', ')}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="info-label" style={{ marginBottom: '0.45rem' }}>
                  Preview (first {Math.min(3, result.papers.length)} rows)
                </div>
                <div className="csv-preview-table-wrap">
                  <table className="csv-preview-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Year</th>
                        <th>Research gap</th>
                        <th>Decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.papers.slice(0, 3).map((paper) => (
                        <tr key={paper.id}>
                          <td>{paper.title || <em>(empty)</em>}</td>
                          <td>{paper.year || '—'}</td>
                          <td>{paper.researchGap || '—'}</td>
                          <td>{paper.decision}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!result || result.papers.length === 0 || isImporting}
            onClick={handleConfirmImport}
          >
            <Upload size={15} aria-hidden="true" />
            {isImporting
              ? 'Importing…'
              : `Import ${result ? result.papers.length : 0} Paper${result && result.papers.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
