import { ExternalLink, X } from 'lucide-react';

interface PrivacyConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function PrivacyConfirmModal({ onConfirm, onCancel }: PrivacyConfirmModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <div>
            <h2 id="privacy-modal-title" className="modal-title">
              Privacy policy
            </h2>
            <p className="modal-subtitle">
              Please review how this app accesses your Google account before continuing.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            aria-label="Close privacy policy"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body stack-sm" style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
          <div>
            <strong>Google account access</strong>
            <p className="muted-copy" style={{ marginTop: '0.2rem' }}>
              This app requests only the <code>drive.file</code> scope. It can only create and
              access the <strong>Literature Review</strong> folder, the <strong>Papers</strong>{' '}
              Google Sheet, and PDF files created or uploaded through this app inside your own
              Google Drive. It cannot see, read, edit, or delete any other files in your Drive.
            </p>
          </div>

          <div>
            <strong>Where your data is stored</strong>
            <p className="muted-copy" style={{ marginTop: '0.2rem' }}>
              All research notes and PDFs are stored strictly in your own Google Drive and Google
              Sheets. Unsaved drafts are kept temporarily in your browser&apos;s{' '}
              <code>localStorage</code> so typed text is never lost if your session expires. Your
              OAuth access token stays in <code>sessionStorage</code> only while this tab is open.
            </p>
          </div>

          <div>
            <strong>No server &amp; no data sharing</strong>
            <p className="muted-copy" style={{ marginTop: '0.2rem' }}>
              There is no backend server. Your data is never sold, shared, or sent to any
              third-party server or analytics service. You can sign out or revoke access anytime
              from your Google Account Permissions.
            </p>
          </div>

          <div>
            <a
              href="./privacy.html"
              target="_blank"
              rel="noreferrer"
              className="paper-ext-link"
            >
              Open full privacy policy page
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            Confirm &amp; sign in
          </button>
        </div>
      </div>
    </div>
  );
}
