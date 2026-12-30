import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, Eye, RefreshCw, Table2 } from 'lucide-react';
import {
  AuthSession,
  loadSession,
  revokeGoogleSession,
  signInWithGoogle,
} from './auth/googleAuth';
import { AppHeader, AppMode, SaveStatus } from './components/AppHeader';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ImportCsvModal } from './components/ImportCsvModal';
import { PaperFormModal } from './components/PaperFormModal';
import { SAMPLE_PAPERS } from './data/samplePapers';
import { MyPapersScreen } from './screens/MyPapersScreen';
import { PaperPage } from './screens/PaperPage';
import { SignInScreen } from './screens/SignInScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import {
  applyPendingDrafts,
  loadFormBuffer,
  loadPendingDrafts,
  PendingDraft,
  queueDeleteDraft,
  queueUpsertDraft,
  removePendingDraft,
  saveFormBuffer,
} from './services/draftStorage';
import {
  appendPapersBatch,
  AuthExpiredError,
  deletePaperById,
  ensureReviewStorage,
  fetchPapers,
  ReviewStorage,
  upsertPaperById,
} from './services/googleSheets';
import { uploadPdfToFolder } from './services/driveUpload';
import { createEmptyPaper, Paper } from './types/paper';

type RouteState =
  | { view: 'papers' }
  | { view: 'summary' }
  | { view: 'paper'; paperId: string };

function parseRouteFromHash(): RouteState {
  const hash = window.location.hash;
  if (hash === '#/summary') return { view: 'summary' };
  const match = hash.match(/^#\/papers\/(.+)$/);
  if (match) return { view: 'paper', paperId: decodeURIComponent(match[1]) };
  return { view: 'papers' };
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [previewActive, setPreviewActive] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [route, setRoute] = useState<RouteState>(() => parseRouteFromHash());
  const selectedPaperId = route.view === 'paper' ? route.paperId : null;

  const [storage, setStorage] = useState<ReviewStorage | null>(null);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [previewPapers, setPreviewPapers] = useState<Paper[]>(() =>
    SAMPLE_PAPERS.map((p) => ({ ...p })),
  );
  const [isLoadingPapers, setIsLoadingPapers] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [pendingDrafts, setPendingDrafts] = useState<Record<string, PendingDraft>>(() =>
    loadPendingDrafts(),
  );

  const [editingPaper, setEditingPaper] = useState<{ paper: Paper; isNew: boolean } | null>(null);
  const [isSavingPaper, setIsSavingPaper] = useState(false);
  const [paperModalError, setPaperModalError] = useState<string | null>(null);
  const [deletingPaper, setDeletingPaper] = useState<Paper | null>(null);
  const [isDeletingPaper, setIsDeletingPaper] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [pdfUploadError, setPdfUploadError] = useState<string | null>(null);

  const storageRef = useRef<ReviewStorage | null>(null);
  storageRef.current = storage;

  const autoSaveTimerRef = useRef<number | null>(null);
  const latestChangedPaperRef = useRef<Paper | null>(null);

  const mode: AppMode = session ? 'google' : previewActive ? 'preview' : 'signed-out';
  const activePapers = mode === 'preview' ? previewPapers : papers;
  const selectedPaper = selectedPaperId
    ? activePapers.find((p) => p.id === selectedPaperId) ?? null
    : null;
  const draftCount = Object.keys(pendingDrafts).length;

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((next: RouteState) => {
    setRoute(next);
    const nextHash =
      next.view === 'summary'
        ? '#/summary'
        : next.view === 'paper'
          ? `#/papers/${encodeURIComponent(next.paperId)}`
          : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  const navigateToPaper = useCallback(
    (paperId: string | null) => {
      navigateTo(paperId ? { view: 'paper', paperId } : { view: 'papers' });
    },
    [navigateTo],
  );

  const loadFromGoogle = useCallback(async (activeSession: AuthSession) => {
    setIsLoadingPapers(true);
    setSyncError(null);
    setSessionExpired(false);
    try {
      const nextStorage =
        storageRef.current ?? (await ensureReviewStorage(activeSession.accessToken));
      setStorage(nextStorage);
      const remotePapers = await fetchPapers(activeSession.accessToken, nextStorage);
      const currentDrafts = loadPendingDrafts();
      setPendingDrafts(currentDrafts);
      setPapers(applyPendingDrafts(remotePapers, currentDrafts));
      setSaveStatus(Object.keys(currentDrafts).length > 0 ? 'failed' : 'saved');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        setSessionExpired(true);
        setSaveStatus('failed');
        setSyncError('Your Google session expired. Sign in again to sync with Google Sheets.');
      } else {
        setSaveStatus('failed');
        setSyncError(err instanceof Error ? err.message : 'Failed to load papers from Drive.');
      }
    } finally {
      setIsLoadingPapers(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    void loadFromGoogle(session);
  }, [session, loadFromGoogle]);

  const clearAutoSaveTimer = () => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAutoSaveTimer();
  }, []);

  const persistSinglePaperToGoogle = useCallback(
    async (paperToSave: Paper, activeSession: AuthSession) => {
      setSaveStatus('saving');
      try {
        const nextStorage =
          storageRef.current ?? (await ensureReviewStorage(activeSession.accessToken));
        setStorage(nextStorage);
        await upsertPaperById(activeSession.accessToken, nextStorage, paperToSave);
        setPendingDrafts(removePendingDraft(paperToSave.id));
        if (latestChangedPaperRef.current?.id === paperToSave.id) {
          latestChangedPaperRef.current = null;
        }
        setSaveStatus('saved');
        setSyncError(null);
        setSessionExpired(false);
        return true;
      } catch (err) {
        setSaveStatus('failed');
        if (err instanceof AuthExpiredError) {
          setSessionExpired(true);
          setSyncError(
            'Your Google login expired. Your typed text is saved safely as a local draft — click "Sign in again & Save" to sync it to Google Sheets.',
          );
        } else {
          setSyncError(
            err instanceof Error
              ? `${err.message} (Your draft is saved locally so nothing was lost.)`
              : 'Save failed. Your draft is saved locally so nothing was lost.',
          );
        }
        return false;
      }
    },
    [],
  );

  const flushPendingDrafts = useCallback(
    async (activeSession: AuthSession, activeStorage: ReviewStorage) => {
      const drafts = Object.values(loadPendingDrafts()).sort((a, b) => a.updatedAt - b.updatedAt);
      if (drafts.length === 0) return;

      setSaveStatus('saving');
      for (const draft of drafts) {
        if (draft.kind === 'upsert') {
          await upsertPaperById(activeSession.accessToken, activeStorage, draft.paper);
          setPendingDrafts(removePendingDraft(draft.paper.id));
        } else {
          await deletePaperById(activeSession.accessToken, activeStorage, draft.paperId);
          setPendingDrafts(removePendingDraft(draft.paperId));
        }
      }
      const refreshed = await fetchPapers(activeSession.accessToken, activeStorage);
      setPapers(refreshed);
      setSaveStatus('saved');
      setSyncError(null);
      setSessionExpired(false);
    },
    [],
  );

  const handleMindMapChange = useCallback(
    (updated: Paper) => {
      if (mode === 'preview') {
        setPreviewPapers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        return;
      }

      if (!session) return;

      setPapers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setPendingDrafts(queueUpsertDraft(updated));
      latestChangedPaperRef.current = updated;

      clearAutoSaveTimer();
      autoSaveTimerRef.current = window.setTimeout(() => {
        autoSaveTimerRef.current = null;
        void persistSinglePaperToGoogle(updated, session);
      }, 1200);
    },
    [mode, persistSinglePaperToGoogle, session],
  );

  const handleMindMapSaveNow = useCallback(() => {
    if (!session || !selectedPaper) return;
    clearAutoSaveTimer();
    void persistSinglePaperToGoogle(selectedPaper, session);
  }, [persistSinglePaperToGoogle, selectedPaper, session]);

  const handleBackFromMindMap = useCallback(() => {
    if (mode === 'google' && session && latestChangedPaperRef.current) {
      clearAutoSaveTimer();
      const pending = latestChangedPaperRef.current;
      void persistSinglePaperToGoogle(pending, session);
    }
    navigateToPaper(null);
  }, [mode, navigateToPaper, persistSinglePaperToGoogle, session]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const nextSession = await signInWithGoogle();
      setPreviewActive(false);
      setSessionExpired(false);
      setSyncError(null);
      setSession(nextSession);

      const drafts = loadPendingDrafts();
      if (Object.keys(drafts).length > 0) {
        const nextStorage =
          storageRef.current ?? (await ensureReviewStorage(nextSession.accessToken));
        setStorage(nextStorage);
        await flushPendingDrafts(nextSession, nextStorage);
      }

      const buffered = loadFormBuffer();
      if (buffered && !editingPaper && parseRouteFromHash().view !== 'paper') {
        setEditingPaper({ paper: buffered, isNew: false });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setIsSigningIn(false);
    }
  }, [editingPaper, flushPendingDrafts]);

  const handleRetryDraftSync = useCallback(async () => {
    if (!session) {
      await handleGoogleSignIn();
      return;
    }
    try {
      setSyncError(null);
      const nextStorage = storageRef.current ?? (await ensureReviewStorage(session.accessToken));
      setStorage(nextStorage);
      await flushPendingDrafts(session, nextStorage);
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        setSessionExpired(true);
        setSaveStatus('failed');
        setSyncError('Your Google session expired. Sign in again to save your local draft(s).');
      } else {
        setSaveStatus('failed');
        setSyncError(err instanceof Error ? err.message : 'Could not sync local drafts.');
      }
    }
  }, [flushPendingDrafts, handleGoogleSignIn, session]);

  const handleEnterPreview = useCallback(() => {
    setAuthError(null);
    setSyncError(null);
    setPreviewPapers(SAMPLE_PAPERS.map((p) => ({ ...p })));
    setPreviewActive(true);
    navigateToPaper(null);
  }, [navigateToPaper]);

  const handleSignOut = useCallback(async () => {
    clearAutoSaveTimer();
    setAuthError(null);
    setSyncError(null);
    setEditingPaper(null);
    setDeletingPaper(null);
    setCsvModalOpen(false);
    navigateToPaper(null);
    if (previewActive) {
      setPreviewActive(false);
      return;
    }
    await revokeGoogleSession(session);
    setSession(null);
    setStorage(null);
    setPapers([]);
    setSaveStatus('idle');
    setSessionExpired(false);
  }, [navigateToPaper, previewActive, session]);

  const handleSavePaper = useCallback(
    async (paperToSave: Paper) => {
      setPaperModalError(null);

      if (mode === 'preview') {
        setPreviewPapers((prev) => {
          const exists = prev.some((p) => p.id === paperToSave.id);
          return exists
            ? prev.map((p) => (p.id === paperToSave.id ? paperToSave : p))
            : [paperToSave, ...prev];
        });
        setEditingPaper(null);
        return;
      }

      if (!session) return;

      setPapers((prev) => {
        const exists = prev.some((p) => p.id === paperToSave.id);
        return exists
          ? prev.map((p) => (p.id === paperToSave.id ? paperToSave : p))
          : [paperToSave, ...prev];
      });
      setPendingDrafts(queueUpsertDraft(paperToSave));
      saveFormBuffer(paperToSave);
      setIsSavingPaper(true);
      setSaveStatus('saving');

      const ok = await persistSinglePaperToGoogle(paperToSave, session);
      setIsSavingPaper(false);
      if (ok) {
        saveFormBuffer(null);
        setEditingPaper(null);
      } else {
        setPaperModalError(
          'Could not save to Google Sheets. Your typed text is saved safely as a local draft.',
        );
      }
    },
    [mode, persistSinglePaperToGoogle, session],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingPaper) return;
    const target = deletingPaper;
    const wasSelected = selectedPaperId === target.id;

    if (mode === 'preview') {
      setPreviewPapers((prev) => prev.filter((p) => p.id !== target.id));
      setDeletingPaper(null);
      if (wasSelected) navigateToPaper(null);
      return;
    }

    if (!session) return;
    clearAutoSaveTimer();
    setIsDeletingPaper(true);
    setSaveStatus('saving');
    setPapers((prev) => prev.filter((p) => p.id !== target.id));
    setPendingDrafts(queueDeleteDraft(target.id, target.title));

    try {
      const nextStorage = storageRef.current ?? (await ensureReviewStorage(session.accessToken));
      setStorage(nextStorage);
      await deletePaperById(session.accessToken, nextStorage, target.id);
      setPendingDrafts(removePendingDraft(target.id));
      setSaveStatus('saved');
      setSyncError(null);
      setSessionExpired(false);
      setDeletingPaper(null);
      if (wasSelected) navigateToPaper(null);
    } catch (err) {
      setSaveStatus('failed');
      setDeletingPaper(null);
      if (wasSelected) navigateToPaper(null);
      if (err instanceof AuthExpiredError) {
        setSessionExpired(true);
        setSyncError(
          'Your Google login expired while deleting. The change is queued locally — sign in again to sync.',
        );
      } else {
        setSyncError(err instanceof Error ? err.message : 'Delete failed. Queued locally.');
      }
    } finally {
      setIsDeletingPaper(false);
    }
  }, [deletingPaper, mode, navigateToPaper, selectedPaperId, session]);

  const handleUploadPdfForPaper = useCallback(
    async (paperTarget: Paper, file: File): Promise<string | null> => {
      setPdfUploadError(null);
      if (mode !== 'google' || !session) {
        setPdfUploadError('PDF upload is disabled in Sample Preview mode.');
        return null;
      }

      setIsUploadingPdf(true);
      try {
        const nextStorage =
          storageRef.current ?? (await ensureReviewStorage(session.accessToken));
        setStorage(nextStorage);
        const uploaded = await uploadPdfToFolder(
          session.accessToken,
          nextStorage.folderId,
          paperTarget,
          file,
        );
        const updatedPaper: Paper = { ...paperTarget, pdfLink: uploaded.webViewLink };

        setPapers((prev) => prev.map((p) => (p.id === updatedPaper.id ? updatedPaper : p)));
        setPendingDrafts(queueUpsertDraft(updatedPaper));
        clearAutoSaveTimer();
        await persistSinglePaperToGoogle(updatedPaper, session);
        return uploaded.webViewLink;
      } catch (err) {
        const msg =
          err instanceof AuthExpiredError
            ? 'Your Google login expired before uploading the PDF. Please sign in again.'
            : err instanceof Error
              ? err.message
              : 'PDF upload failed.';
        setPdfUploadError(msg);
        if (err instanceof AuthExpiredError) {
          setSessionExpired(true);
          setSaveStatus('failed');
          setSyncError(msg);
        }
        return null;
      } finally {
        setIsUploadingPdf(false);
      }
    },
    [mode, persistSinglePaperToGoogle, session],
  );

  const handleImportCsv = useCallback(
    async (importedPapers: Paper[]) => {
      if (mode === 'preview') {
        setPreviewPapers((prev) => [...importedPapers, ...prev]);
        setCsvModalOpen(false);
        return;
      }

      if (!session) return;
      setIsImportingCsv(true);
      setSaveStatus('saving');
      try {
        const nextStorage = storageRef.current ?? (await ensureReviewStorage(session.accessToken));
        setStorage(nextStorage);
        await appendPapersBatch(session.accessToken, nextStorage, importedPapers);
        const refreshed = await fetchPapers(session.accessToken, nextStorage);
        const currentDrafts = loadPendingDrafts();
        setPapers(applyPendingDrafts(refreshed, currentDrafts));
        setSaveStatus(Object.keys(currentDrafts).length > 0 ? 'failed' : 'saved');
        setSyncError(null);
        setCsvModalOpen(false);
      } catch (err) {
        setSaveStatus('failed');
        if (err instanceof AuthExpiredError) {
          setSessionExpired(true);
          setSyncError(
            'Your Google login expired before CSV import finished. Please sign in again.',
          );
        } else {
          setSyncError(err instanceof Error ? err.message : 'CSV import failed.');
        }
      } finally {
        setIsImportingCsv(false);
      }
    },
    [mode, session],
  );

  const userLabel =
    session?.user?.displayName || session?.user?.emailAddress || 'Signed in with Google';

  return (
    <div className="app-shell">
      <AppHeader
        mode={mode}
        userLabel={userLabel}
        saveStatus={mode === 'google' ? saveStatus : 'idle'}
        onSignOut={handleSignOut}
      />

      <main className="app-main">
        {mode === 'signed-out' ? (
          <SignInScreen
            isSigningIn={isSigningIn}
            errorMessage={authError}
            onGoogleSignIn={handleGoogleSignIn}
            onEnterPreview={handleEnterPreview}
          />
        ) : (
          <div className="stack-md">
            {mode === 'preview' && (
              <div className="alert alert--preview" role="status">
                <Eye size={19} aria-hidden="true" />
                <div className="alert-content">
                  <strong>Sample Preview Mode — Sample data only</strong>
                  You can add, edit, delete, open the Mind Map, search, filter, and import CSV
                  safely here. Nothing in Sample Preview is ever sent or written to your Google
                  Drive.
                </div>
              </div>
            )}

            {mode === 'google' && (syncError || sessionExpired || draftCount > 0) && (
              <div className="alert alert--err recovery-banner no-print" role="alert">
                <AlertTriangle size={19} aria-hidden="true" />
                <div className="alert-content">
                  <strong>
                    {sessionExpired
                      ? 'Google login expired — your draft is safe locally'
                      : `${draftCount} unsaved local draft${draftCount === 1 ? '' : 's'} waiting to sync`}
                  </strong>
                  <span>
                    {syncError ||
                      'Some changes are stored safely in your browser and have not reached Google Sheets yet.'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={sessionExpired ? handleGoogleSignIn : handleRetryDraftSync}
                  disabled={isSigningIn}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  {sessionExpired ? 'Sign in again & Save' : 'Retry Save'}
                </button>
              </div>
            )}

            <nav className="nav-tabs no-print" aria-label="Main sections">
              <button
                type="button"
                className={`nav-tab ${route.view === 'papers' || route.view === 'paper' ? 'is-active' : ''}`}
                onClick={() => {
                  if (mode === 'google' && session && latestChangedPaperRef.current) {
                    clearAutoSaveTimer();
                    void persistSinglePaperToGoogle(latestChangedPaperRef.current, session);
                  }
                  navigateTo({ view: 'papers' });
                }}
              >
                <BookOpen size={16} aria-hidden="true" />
                My Papers
                <span className="nav-tab-count">{activePapers.length}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${route.view === 'summary' ? 'is-active' : ''}`}
                onClick={() => {
                  if (mode === 'google' && session && latestChangedPaperRef.current) {
                    clearAutoSaveTimer();
                    void persistSinglePaperToGoogle(latestChangedPaperRef.current, session);
                  }
                  navigateTo({ view: 'summary' });
                }}
              >
                <Table2 size={16} aria-hidden="true" />
                Summary &amp; Export
              </button>
            </nav>

            {selectedPaper ? (
              <PaperPage
                paper={selectedPaper}
                mode={mode}
                saveStatus={saveStatus}
                hasUnsavedDraft={Boolean(pendingDrafts[selectedPaper.id])}
                onChange={handleMindMapChange}
                onSaveNow={handleMindMapSaveNow}
                onUploadPdf={handleUploadPdfForPaper}
                isUploadingPdf={isUploadingPdf}
                pdfUploadError={pdfUploadError}
                onClearPdfError={() => setPdfUploadError(null)}
                onBack={handleBackFromMindMap}
                onDelete={() => setDeletingPaper(selectedPaper)}
              />
            ) : route.view === 'summary' ? (
              <SummaryScreen
                papers={activePapers}
                mode={mode}
                onOpenPaper={(paper) => navigateToPaper(paper.id)}
              />
            ) : (
              <MyPapersScreen
                mode={mode}
                papers={activePapers}
                pendingDrafts={mode === 'google' ? pendingDrafts : {}}
                spreadsheetUrl={storage?.spreadsheetUrl}
                isLoading={mode === 'google' && isLoadingPapers}
                onRefresh={
                  mode === 'google' && session ? () => void loadFromGoogle(session) : undefined
                }
                onAddClick={() => {
                  setPaperModalError(null);
                  setEditingPaper({ paper: createEmptyPaper(), isNew: true });
                }}
                onOpenPaper={(paper) => navigateToPaper(paper.id)}
                onEditClick={(paper) => {
                  setPaperModalError(null);
                  setEditingPaper({ paper: { ...paper }, isNew: false });
                }}
                onDeleteClick={(paper) => setDeletingPaper(paper)}
                onImportCsvClick={() => setCsvModalOpen(true)}
              />
            )}
          </div>
        )}
      </main>

      {editingPaper && (
        <PaperFormModal
          initialPaper={editingPaper.paper}
          isNew={editingPaper.isNew}
          isSaving={isSavingPaper}
          isPreview={mode === 'preview'}
          errorMessage={paperModalError}
          onSave={handleSavePaper}
          onUploadPdf={mode === 'google' ? handleUploadPdfForPaper : undefined}
          onClose={() => {
            setPaperModalError(null);
            setEditingPaper(null);
          }}
        />
      )}

      {deletingPaper && (
        <ConfirmDeleteModal
          paper={deletingPaper}
          isDeleting={isDeletingPaper}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeletingPaper(null)}
        />
      )}

      {csvModalOpen && (
        <ImportCsvModal
          isImporting={isImportingCsv}
          isPreview={mode === 'preview'}
          onImport={handleImportCsv}
          onClose={() => setCsvModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
