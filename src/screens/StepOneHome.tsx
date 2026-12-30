import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, RefreshCw, ShieldCheck } from 'lucide-react';
import { AuthSession, DRIVE_FILE_SCOPE, formatTimeRemaining } from '../auth/googleAuth';

interface StepOneHomeProps {
  mode: 'google' | 'preview';
  session: AuthSession | null;
  onRefreshToken: () => void;
  isRefreshing: boolean;
}

const ROADMAP = [
  { label: 'Step 1 — Theme, Google Sign-In (drive.file only) & Sample Preview', status: 'Completed' },
  { label: 'Step 2 — Drive folder/Sheet saving, My Papers & Import CSV', status: 'Next' },
  { label: 'Step 3 — Paper mind-map (7 boxes + wide yellow Research gap)', status: 'Planned' },
  { label: 'Step 4 — PDF upload to Drive folder', status: 'Planned' },
  { label: 'Step 5 — Summary table, A4 landscape Bangla PDF & Excel (.xlsx)', status: 'Planned' },
];

export function StepOneHome({ mode, session, onRefreshToken, isRefreshing }: StepOneHomeProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (mode !== 'google' || !session) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [mode, session]);

  return (
    <div className="stack-sm">
      {mode === 'preview' ? (
        <div className="alert alert--preview" role="status">
          <Eye size={19} aria-hidden="true" />
          <div className="alert-content">
            <strong>Sample Preview Mode is active</strong>
            You are viewing an offline preview session. In Steps 2–5, this mode will load realistic
            sample papers only and will never connect or write to your Google Drive.
          </div>
        </div>
      ) : (
        <div className="alert" role="status">
          <CheckCircle2 size={19} aria-hidden="true" color="#4ade80" />
          <div className="alert-content">
            <strong>Google Sign-In verified!</strong>
            Your OAuth access token is active in this browser tab. Drive folder creation and Sheet
            saving will be enabled in Step 2.
          </div>
        </div>
      )}

      <section className="panel" aria-labelledby="session-heading">
        <h2 id="session-heading" className="panel-title">
          <ShieldCheck size={20} aria-hidden="true" color="#dfc073" />
          Step 1 Session Status
        </h2>

        <div className="info-grid">
          <div className="info-tile">
            <div className="info-label">Current Mode</div>
            <div className="info-value">
              {mode === 'preview' ? 'Sample Preview (local only)' : 'Google Account (OAuth 2.0)'}
            </div>
          </div>

          <div className="info-tile">
            <div className="info-label">Account / Identity</div>
            <div className="info-value">
              {mode === 'preview'
                ? 'Sample User (no Google login)'
                : session?.user?.displayName ||
                  session?.user?.emailAddress ||
                  'Signed in with Google'}
            </div>
          </div>

          <div className="info-tile">
            <div className="info-label">Requested Scope</div>
            <div className="info-value">
              <code>{mode === 'preview' ? 'None (offline)' : session?.scope || DRIVE_FILE_SCOPE}</code>
            </div>
          </div>

          <div className="info-tile">
            <div className="info-label">Token Time Remaining</div>
            <div className="info-value">
              {mode === 'preview'
                ? 'N/A (no token)'
                : session
                  ? formatTimeRemaining(session.expiresAt, now)
                  : 'Expired'}
            </div>
          </div>
        </div>

        {mode === 'google' && (
          <div className="row-wrap" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRefreshToken}
              disabled={isRefreshing}
            >
              <RefreshCw size={15} aria-hidden="true" />
              {isRefreshing ? 'Refreshing token…' : 'Refresh Google Token'}
            </button>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading" className="panel-title">
          Build Progress
        </h2>
        <ul className="roadmap-list">
          {ROADMAP.map((item, idx) => (
            <li
              key={item.label}
              className={`roadmap-item ${idx === 0 ? 'roadmap-item--done' : ''}`}
            >
              <span>{item.label}</span>
              <span className="roadmap-step-tag">{item.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
