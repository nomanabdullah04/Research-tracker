import { AuthExpiredError, GoogleApiError } from './googleSheets';
import { Paper } from '../types/paper';

export const MAX_PDF_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface UploadedPdfResult {
  fileId: string;
  name: string;
  webViewLink: string;
}

export function validatePdfFile(file: File): string | null {
  const nameLower = file.name.toLowerCase();
  const isPdfType = file.type === 'application/pdf' || nameLower.endsWith('.pdf');
  if (!isPdfType) {
    return 'Please select a valid PDF (.pdf) file.';
  }
  if (file.size === 0) {
    return 'The selected PDF file appears to be empty.';
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `PDF is ${sizeMb} MB, which exceeds the 25 MB upload limit. Please compress it first or paste a Drive link manually.`;
  }
  return null;
}

export function buildPdfFileName(paper: Paper, originalName: string): string {
  const safeOriginal = originalName
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  const hasExt = safeOriginal.toLowerCase().endsWith('.pdf');
  const baseName = hasExt ? safeOriginal : `${safeOriginal || 'paper'}.pdf`;
  const idPrefix = paper.id.trim().replace(/[\\/:*?"<>|\s]+/g, '-');
  if (!idPrefix || baseName.startsWith(idPrefix)) {
    return baseName;
  }
  return `${idPrefix}_${baseName}`;
}

export function buildMultipartRelatedBody(
  metadata: Record<string, unknown>,
  file: Blob,
  contentType = 'application/pdf',
): { body: Blob; contentTypeHeader: string } {
  const boundary = `lrt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const preamble =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`;
  const epilogue = `\r\n--${boundary}--`;

  return {
    body: new Blob([preamble, file, epilogue], {
      type: `multipart/related; boundary=${boundary}`,
    }),
    contentTypeHeader: `multipart/related; boundary=${boundary}`,
  };
}

export async function uploadPdfToFolder(
  accessToken: string,
  folderId: string,
  paper: Paper,
  file: File,
): Promise<UploadedPdfResult> {
  if (!accessToken) {
    throw new AuthExpiredError();
  }

  const validationError = validatePdfFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const fileName = buildPdfFileName(paper, file.name);
  const metadata = {
    name: fileName,
    mimeType: 'application/pdf',
    parents: [folderId],
  };

  const { body, contentTypeHeader } = buildMultipartRelatedBody(metadata, file, 'application/pdf');

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,mimeType',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentTypeHeader,
      },
      body,
    },
  );

  if (response.status === 401) {
    throw new AuthExpiredError();
  }

  if (!response.ok) {
    let detail = `PDF upload failed (${response.status})`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        detail = errJson.error.message;
      }
    } catch {
    }
    throw new GoogleApiError(detail, response.status);
  }

  const data = (await response.json()) as {
    id?: string;
    name?: string;
    webViewLink?: string;
  };

  if (!data.id) {
    throw new Error('Google Drive did not return an uploaded file ID.');
  }

  return {
    fileId: data.id,
    name: data.name || fileName,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
  };
}
