import { describe, expect, it } from 'vitest';
import {
  applyPendingDrafts,
  loadFormBuffer,
  loadPendingDrafts,
  queueDeleteDraft,
  queueUpsertDraft,
  removePendingDraft,
  saveFormBuffer,
} from './draftStorage';
import { createEmptyPaper } from '../types/paper';

describe('draftStorage', () => {
  it('persists, merges, and removes local pending drafts safely', () => {
    const p1 = createEmptyPaper({ id: 'P-1', title: 'Remote 1' });
    const p2 = createEmptyPaper({ id: 'P-2', title: 'Remote 2' });
    const p1Updated = { ...p1, title: 'Local Draft 1' };
    const p3 = createEmptyPaper({ id: 'P-3', title: 'Unsaved New Paper' });

    queueUpsertDraft(p1Updated);
    queueUpsertDraft(p3);
    queueDeleteDraft('P-2', 'Remote 2');

    const loaded = loadPendingDrafts();
    expect(Object.keys(loaded)).toHaveLength(3);

    const merged = applyPendingDrafts([p1, p2], loaded);
    expect(merged.map((p) => p.title)).toEqual(['Local Draft 1', 'Unsaved New Paper']);

    removePendingDraft('P-3');
    expect(Object.keys(loadPendingDrafts())).toHaveLength(2);
  });

  it('buffers and clears an in-progress form across reloads', () => {
    const draft = createEmptyPaper({ id: 'P-BUF', title: 'Half typed paper' });
    saveFormBuffer(draft);
    expect(loadFormBuffer()?.title).toBe('Half typed paper');

    saveFormBuffer(null);
    expect(loadFormBuffer()).toBeNull();
  });
});
