import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  appendPaper,
  AuthExpiredError,
  deletePaperById,
  ensureReviewStorage,
  upsertPaperById,
} from './googleSheets';
import { createEmptyPaper, SHEET_HEADERS } from '../types/paper';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('googleSheets service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates Literature Review folder and Papers sheet with RAW headers when missing', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      if (url.includes('/drive/v3/files?') && method === 'GET' && url.includes('folder')) {
        return jsonResponse({ files: [] });
      }
      if (url.includes('/drive/v3/files?') && method === 'POST') {
        const body = JSON.parse(String(init?.body));
        if (body.mimeType === 'application/vnd.google-apps.folder') {
          expect(body.name).toBe('Literature Review');
          return jsonResponse({ id: 'folder-123' });
        }
        expect(body.name).toBe('Papers');
        expect(body.parents).toEqual(['folder-123']);
        return jsonResponse({ id: 'sheet-456' });
      }
      if (url.includes('/drive/v3/files?') && method === 'GET' && url.includes('spreadsheet')) {
        return jsonResponse({ files: [] });
      }
      if (url.includes('fields=spreadsheetUrl')) {
        return jsonResponse({
          spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-456/edit',
          sheets: [{ properties: { sheetId: 0, title: 'Sheet1' } }],
        });
      }
      if (url.includes('/values/') && method === 'GET') {
        return jsonResponse({ values: [] });
      }
      if (url.includes('/values/') && method === 'PUT') {
        expect(url).toContain('valueInputOption=RAW');
        const body = JSON.parse(String(init?.body));
        expect(body.values[0]).toEqual([...SHEET_HEADERS]);
        return jsonResponse({});
      }
      if (url.includes(':batchUpdate') && method === 'POST') {
        return jsonResponse({});
      }
      throw new Error(`Unexpected call: ${method} ${url}`);
    });

    vi.stubGlobal('fetch', fetchMock);

    const storage = await ensureReviewStorage('valid-token');
    expect(storage.folderId).toBe('folder-123');
    expect(storage.spreadsheetId).toBe('sheet-456');
    expect(storage.sheetTitle).toBe('Sheet1');
  });

  it('writes formula-like values verbatim with valueInputOption=RAW on append', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    const paper = createEmptyPaper({
      id: 'P-RAW-1',
      title: '=SUM(A1:A10)',
      researchGap: '+CMD("test") @mention',
      findings: '-100 + 200',
    });

    await appendPaper(
      'valid-token',
      {
        folderId: 'f1',
        spreadsheetId: 's1',
        sheetTitle: 'Sheet1',
        sheetId: 0,
        spreadsheetUrl: 'https://example.com',
      },
      paper,
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain(':append?valueInputOption=RAW');
    const body = JSON.parse(String(init.body));
    expect(body.values[0][2]).toBe('=SUM(A1:A10)');
    expect(body.values[0][13]).toBe('-100 + 200');
    expect(body.values[0][16]).toBe('+CMD("test") @mention');
  });

  it('updates the exact row matching ID using valueInputOption=RAW', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if ((init?.method ?? 'GET') === 'GET') {
        return jsonResponse({ values: [['P-OTHER'], ['P-TARGET'], ['P-THIRD']] });
      }
      expect(url).toContain('valueInputOption=RAW');
      expect(decodeURIComponent(url)).toContain("!'A3:S3'".replace(/'/g, ''));
      return jsonResponse({});
    });
    vi.stubGlobal('fetch', fetchMock);

    await upsertPaperById(
      'valid-token',
      {
        folderId: 'f1',
        spreadsheetId: 's1',
        sheetTitle: 'Sheet1',
        sheetId: 0,
        spreadsheetUrl: 'https://example.com',
      },
      createEmptyPaper({ id: 'P-TARGET', title: 'Updated Title' }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(decodeURIComponent(fetchMock.mock.calls[1][0] as string)).toContain('!A3:S3');
  });

  it('deletes the exact row matching ID via deleteDimension', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if ((init?.method ?? 'GET') === 'GET') {
        return jsonResponse({ values: [['P-1'], ['P-2'], ['P-3']] });
      }
      const body = JSON.parse(String(init?.body));
      expect(body.requests[0].deleteDimension.range).toEqual({
        sheetId: 7,
        dimension: 'ROWS',
        startIndex: 2, // row 3 is index 2
        endIndex: 3,
      });
      return jsonResponse({});
    });
    vi.stubGlobal('fetch', fetchMock);

    const deleted = await deletePaperById(
      'valid-token',
      {
        folderId: 'f1',
        spreadsheetId: 's1',
        sheetTitle: 'PapersTab',
        sheetId: 7,
        spreadsheetUrl: 'https://example.com',
      },
      'P-2',
    );
    expect(deleted).toBe(true);
  });

  it('throws AuthExpiredError on HTTP 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 401)));

    await expect(ensureReviewStorage('expired-token')).rejects.toBeInstanceOf(AuthExpiredError);
  });
});
