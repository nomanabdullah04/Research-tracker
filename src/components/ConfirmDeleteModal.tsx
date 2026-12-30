import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Paper } from '../types/paper';

interface ConfirmDeleteModalProps {
  paper: Paper;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  paper,
  isDeleting,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="modal-card modal-card--narrow">
        <div className="modal-header">
          <h2 id="delete-modal-title" className="modal-title" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <AlertTriangle size={20} aria-hidden="true" />
            Delete this paper?
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            aria-label="Close delete confirmation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body stack-sm">
          <p className="muted-copy">
            Are you sure you want to permanently remove this paper from your list
            {paper.id.startsWith('SAMPLE-') ? ' (sample preview only)' : ' and Google Sheet'}?
          </p>
          <div className="delete-preview">
            <strong>{paper.title || '(Untitled paper)'}</strong>
            <span>
              {[paper.authors, paper.year].filter(Boolean).join(' · ') || `ID: ${paper.id}`}
            </span>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            <Trash2 size={15} aria-hidden="true" />
            {isDeleting ? 'Deleting…' : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
