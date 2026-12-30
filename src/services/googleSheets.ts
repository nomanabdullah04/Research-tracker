import { Paper, paperToRow, rowToPaper, SHEET_HEADERS } from '../types/paper';

export const DRIVE_FOLDER_NAME = 'Literature Review';
export const PAPERS_SHEET_NAME = 'Papers';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SHEET_MIME = 'application/vnd.google-apps.spreadsheet';

export interface ReviewStorage {
  folderId: string;
  spreadsheetId: string;
  sheetTitle: string;
  sheetId: number;
  spreadsheetUrl: string;
}

export class AuthExpiredError extends Error {
  constructor(message = 'Your Google sign-in session expired. Please sign in again.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export class GoogleApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
  }
}

async function apiFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  if (!accessToken) {
    throw new AuthExpiredError();
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401) {
    throw new AuthExpiredError();
  }

  if (!response.ok) {
    let detail = `Google API error (${response.status})`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        detail = errJson.error.message;
      }
    } catch {
    }
    throw new GoogleApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function quoteSheetTitle(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

async function findDriveFile(
  accessToken: string,
  query: string,
): Promise<{ id: string; name: string } | null> {
  const params = new URLSearchParams({
    q: query,
    spaces: 'drive',
    fields: 'files(id,name,modifiedTime)',
    orderBy: 'createdTime asc',
    pageSize: '5',
  });
  const result = await apiFetch<{ files?: Array<{ id: string; name: string }> }>(
    `${DRIVE_API}/files?${params.toString()}`,
    accessToken,
  );
  return result.files?.[0] ?? null;
}

async function findOrCreateFolder(accessToken: string): Promise<string> {
  const query = `name='${escapeDriveQuery(DRIVE_FOLDER_NAME)}' and mimeType='${FOLDER_MIME}' and trashed=false`;
  const existing = await findDriveFile(accessToken, query);
  if (existing) return existing.id;

  const created = await apiFetch<{ id: string }>(
    `${DRIVE_API}/files?fields=id,name`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: FOLDER_MIME,
      }),
    },
  );
  return created.id;
}

async function findOrCreatePapersSheet(
  accessToken: string,
  folderId: string,
): Promise<string> {
  const query = `name='${escapeDriveQuery(PAPERS_SHEET_NAME)}' and mimeType='${SHEET_MIME}' and '${escapeDriveQuery(folderId)}' in parents and trashed=false`;
  const existing = await findDriveFile(accessToken, query);
  if (existing) return existing.id;

  const created = await apiFetch<{ id: string }>(
    `${DRIVE_API}/files?fields=id,name`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        name: PAPERS_SHEET_NAME,
        mimeType: SHEET_MIME,
        parents: [folderId],
      }),
    },
  );
  return created.id;
}

async function getFirstSheetMeta(
  accessToken: string,
  spreadsheetId: string,
): Promise<{ sheetTitle: string; sheetId: number; spreadsheetUrl: string }> {
  const meta = await apiFetch<{
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetUrl,sheets(properties(sheetId,title))`,
    accessToken,
  );

  const first = meta.sheets?.[0]?.properties;
  return {
    sheetTitle: first?.title || 'Sheet1',
    sheetId: typeof first?.sheetId === 'number' ? first.sheetId : 0,
    spreadsheetUrl:
      meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

async function ensureHeadersAndFormat(
  accessToken: string,
  storage: ReviewStorage,
): Promise<void> {
  const headerRange = encodeURIComponent(`${quoteSheetTitle(storage.sheetTitle)}!A1:S1`);
  const existing = await apiFetch<{ values?: string[][] }>(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${headerRange}`,
    accessToken,
  );

  const firstRow = existing.values?.[0] ?? [];
  const hasAnyHeader = firstRow.some((cell) => String(cell ?? '').trim().length > 0);
  if (hasAnyHeader) return;

  await apiFetch(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${headerRange}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${quoteSheetTitle(storage.sheetTitle)}!A1:S1`,
        majorDimension: 'ROWS',
        values: [[...SHEET_HEADERS]],
      }),
    },
  );

  try {
    await apiFetch(
      `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              repeatCell: {
                range: {
                  sheetId: storage.sheetId,
                  startRowIndex: 0,
                  endRowIndex: 1,
                  startColumnIndex: 0,
                  endColumnIndex: SHEET_HEADERS.length,
                },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: { red: 0.42, green: 0.114, blue: 0.184 },
                    textFormat: {
                      bold: true,
                      foregroundColor: { red: 1, green: 0.98, blue: 0.94 },
                    },
                    wrapStrategy: 'WRAP',
                    verticalAlignment: 'MIDDLE',
                  },
                },
                fields:
                  'userEnteredFormat(backgroundColor,textFormat,wrapStrategy,verticalAlignment)',
              },
            },
            {
              updateSheetProperties: {
                properties: {
                  sheetId: storage.sheetId,
                  gridProperties: { frozenRowCount: 1 },
                },
                fields: 'gridProperties.frozenRowCount',
              },
            },
          ],
        }),
      },
    );
  } catch {
  }
}

export async function ensureReviewStorage(accessToken: string): Promise<ReviewStorage> {
  const folderId = await findOrCreateFolder(accessToken);
  const spreadsheetId = await findOrCreatePapersSheet(accessToken, folderId);
  const meta = await getFirstSheetMeta(accessToken, spreadsheetId);
  const storage: ReviewStorage = {
    folderId,
    spreadsheetId,
    ...meta,
  };
  await ensureHeadersAndFormat(accessToken, storage);
  return storage;
}

export async function fetchPapers(
  accessToken: string,
  storage: ReviewStorage,
): Promise<Paper[]> {
  const range = encodeURIComponent(`${quoteSheetTitle(storage.sheetTitle)}!A2:S`);
  const data = await apiFetch<{ values?: unknown[][] }>(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${range}?valueRenderOption=UNFORMATTED_VALUE`,
    accessToken,
  );
  const rows = data.values ?? [];
  return rows
    .filter((row) => row.some((cell) => String(cell ?? '').trim().length > 0))
    .map((row) => rowToPaper(row));
}

async function findRowNumberById(
  accessToken: string,
  storage: ReviewStorage,
  paperId: string,
): Promise<number | null> {
  const range = encodeURIComponent(`${quoteSheetTitle(storage.sheetTitle)}!A2:A`);
  const data = await apiFetch<{ values?: unknown[][] }>(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${range}`,
    accessToken,
  );
  const rows = data.values ?? [];
  const target = paperId.trim();
  for (let i = 0; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] ?? '').trim() === target) {
      return i + 2; // 1-indexed sheet row; row 1 is headers.
    }
  }
  return null;
}

export async function appendPapersBatch(
  accessToken: string,
  storage: ReviewStorage,
  papers: Paper[],
): Promise<void> {
  if (papers.length === 0) return;
  const range = encodeURIComponent(`${quoteSheetTitle(storage.sheetTitle)}!A:S`);
  await apiFetch(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: papers.map((p) => paperToRow(p)),
      }),
    },
  );
}

export async function appendPaper(
  accessToken: string,
  storage: ReviewStorage,
  paper: Paper,
): Promise<void> {
  return appendPapersBatch(accessToken, storage, [paper]);
}

export async function upsertPaperById(
  accessToken: string,
  storage: ReviewStorage,
  paper: Paper,
): Promise<void> {
  const rowNumber = await findRowNumberById(accessToken, storage, paper.id);
  if (rowNumber === null) {
    await appendPaper(accessToken, storage, paper);
    return;
  }

  const rangeA1 = `${quoteSheetTitle(storage.sheetTitle)}!A${rowNumber}:S${rowNumber}`;
  await apiFetch(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}/values/${encodeURIComponent(rangeA1)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: rangeA1,
        majorDimension: 'ROWS',
        values: [paperToRow(paper)],
      }),
    },
  );
}

export async function deletePaperById(
  accessToken: string,
  storage: ReviewStorage,
  paperId: string,
): Promise<boolean> {
  const rowNumber = await findRowNumberById(accessToken, storage, paperId);
  if (rowNumber === null) return false;

  await apiFetch(
    `${SHEETS_API}/${encodeURIComponent(storage.spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: storage.sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1, // 0-indexed inclusive
                endIndex: rowNumber, // 0-indexed exclusive
              },
            },
          },
        ],
      }),
    },
  );
  return true;
}
