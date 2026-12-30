import { Paper } from '../types/paper';

const PENDING_DRAFTS_KEY = 'lrt_pending_drafts_v1';
const FORM_BUFFER_KEY = 'lrt_form_buffer_v1';

export type PendingDraft =
  | { kind: 'upsert'; paper: Paper; updatedAt: number }
  | { kind: 'delete'; paperId: string; title: string; updatedAt: number };

export function loadPendingDrafts(): Record<string, PendingDraft> {
  try {
    const raw = localStorage.getItem(PENDING_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PendingDraft>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePendingDrafts(drafts: Record<string, PendingDraft>): void {
  try {
    if (Object.keys(drafts).length === 0) {
      localStorage.removeItem(PENDING_DRAFTS_KEY);
      return;
    }
    localStorage.setItem(PENDING_DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
  }
}

export function queueUpsertDraft(paper: Paper): Record<string, PendingDraft> {
  const drafts = loadPendingDrafts();
  drafts[paper.id] = { kind: 'upsert', paper, updatedAt: Date.now() };
  writePendingDrafts(drafts);
  return drafts;
}

export function queueDeleteDraft(paperId: string, title: string): Record<string, PendingDraft> {
  const drafts = loadPendingDrafts();
  drafts[paperId] = { kind: 'delete', paperId, title, updatedAt: Date.now() };
  writePendingDrafts(drafts);
  return drafts;
}

export function removePendingDraft(paperId: string): Record<string, PendingDraft> {
  const drafts = loadPendingDrafts();
  delete drafts[paperId];
  writePendingDrafts(drafts);
  return drafts;
}

export function clearPendingDrafts(): void {
  try {
    localStorage.removeItem(PENDING_DRAFTS_KEY);
  } catch {
  }
}

export function saveFormBuffer(paper: Paper | null): void {
  try {
    if (!paper) {
      localStorage.removeItem(FORM_BUFFER_KEY);
      return;
    }
    localStorage.setItem(FORM_BUFFER_KEY, JSON.stringify(paper));
  } catch {
  }
}

export function loadFormBuffer(): Paper | null {
  try {
    const raw = localStorage.getItem(FORM_BUFFER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Paper;
  } catch {
    return null;
  }
}

export function applyPendingDrafts(
  remotePapers: Paper[],
  drafts: Record<string, PendingDraft>,
): Paper[] {
  const byId = new Map<string, Paper>();
  for (const paper of remotePapers) {
    byId.set(paper.id, paper);
  }
  const entries = Object.values(drafts).sort((a, b) => a.updatedAt - b.updatedAt);
  for (const entry of entries) {
    if (entry.kind === 'delete') {
      byId.delete(entry.paperId);
    } else {
      byId.set(entry.paper.id, entry.paper);
    }
  }
  return Array.from(byId.values());
}
