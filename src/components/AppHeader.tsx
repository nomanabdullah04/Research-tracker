import { AlertTriangle, CheckCircle2, Eye, Loader2, LogOut } from 'lucide-react';

export type AppMode = 'signed-out' | 'google' | 'preview';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed';

interface AppHeaderProps {
  mode: AppMode;
  userLabel?: string;
  saveStatus?: SaveStatus;
  onSignOut?: () => void;
}

export function AppHeader({ mode, userLabel, saveStatus = 'idle', onSignOut }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="brand-block">
          <h1 className="brand-name">Abdullah Al Noman</h1>
          <p className="brand-meta">Computer Science and Engineering, Comilla University</p>
        </div>

        <div className="header-actions">
          {mode === 'google' && saveStatus !== 'idle' && (
            <span
              className={`status-pill ${
                saveStatus === 'saved'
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
              {saveStatus === 'saved' && (
                <>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Saved
                </>
              )}
              {saveStatus === 'failed' && (
                <>
                  <AlertTriangle size={13} aria-hidden="true" />
                  Save failed
                </>
              )}
            </span>
          )}

          {mode === 'preview' && (
            <span className="status-pill status-pill--preview" role="status">
              <Eye size={14} aria-hidden="true" />
              Sample Preview (never saved to Drive)
            </span>
          )}

          {mode === 'google' && (
            <span className="status-pill status-pill--ok" role="status">
              <span className="status-dot" aria-hidden="true" />
              {userLabel || 'Signed in with Google'}
            </span>
          )}

          {mode !== 'signed-out' && onSignOut && (
            <button type="button" className="btn btn-ghost" onClick={onSignOut}>
              <LogOut size={15} aria-hidden="true" />
              {mode === 'preview' ? 'Exit Preview' : 'Sign out'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
