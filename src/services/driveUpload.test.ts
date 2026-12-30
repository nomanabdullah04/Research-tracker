import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPdfFileName,
  MAX_PDF_SIZE_BYTES,
  uploadPdfToFolder,
  validatePdfFile,
} from './driveUpload';
import { AuthExpiredError } from './googleSheets';
import { createEmptyPaper } from '../types/paper';

function readBlobAsText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe('driveUpload service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates PDF type, non-empty size, and 25 MB limit', () => {
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    expect(validatePdfFile(badFile)).toMatch(/valid PDF/i);

    const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validatePdfFile(emptyPdf)).toMatch(/empty/i);

    const hugePdf = new File(['x'], 'big.pdf', { type: 'application/pdf' });
    Object.defineProperty(hugePdf, 'size', { value: MAX_PDF_SIZE_BYTES + 1024 });
    expect(validatePdfFile(hugePdf)).toMatch(/25 MB/i);

    const goodPdf = new File(['%PDF-1.4'], 'paper.pdf', { type: 'application/pdf' });
    expect(validatePdfFile(goodPdf)).toBeNull();
  });

  it('builds safe PDF filenames prefixed with paper ID', () => {
    const paper = createEmptyPaper({ id: 'P-2026-01' });
    expect(buildPdfFileName(paper, 'my:weird/paper?.pdf')).toBe('P-2026-01_my_weird_paper_.pdf');
    expect(buildPdfFileName(paper, 'P-2026-01_existing.pdf')).toBe('P-2026-01_existing.pdf');
  });

  it('uploads multipart/related PDF into the Literature Review folder and returns webViewLink', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'drive-pdf-999',
          name: 'P-1_study.pdf',
          webViewLink: 'https://drive.google.com/file/d/drive-pdf-999/view',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const paper = createEmptyPaper({ id: 'P-1', title: 'Test PDF Paper' });
    const file = new File(['%PDF-1.4 mock'], 'study.pdf', { type: 'application/pdf' });

    const res = await uploadPdfToFolder('valid-token', 'folder-abc', paper, file);

    expect(res.fileId).toBe('drive-pdf-999');
    expect(res.webViewLink).toBe('https://drive.google.com/file/d/drive-pdf-999/view');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('upload/drive/v3/files?uploadType=multipart');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer valid-token');
    expect(headers['Content-Type']).toMatch(/^multipart\/related; boundary=/);

    const rawBody = await readBlobAsText(init.body as Blob);
    expect(rawBody).toContain('"parents":["folder-abc"]');
    expect(rawBody).toContain('"mimeType":"application/pdf"');
    expect(rawBody).toContain('%PDF-1.4 mock');
  });

  it('throws AuthExpiredError on HTTP 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })));
    const paper = createEmptyPaper({ id: 'P-1' });
    const file = new File(['%PDF-1.4'], 'test.pdf', { type: 'application/pdf' });

    await expect(uploadPdfToFolder('expired', 'folder-abc', paper, file)).rejects.toBeInstanceOf(
      AuthExpiredError,
    );
  });
});
