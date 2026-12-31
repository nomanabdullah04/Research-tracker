export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const SESSION_STORAGE_KEY = 'lrt_google_session_v1';

export interface GoogleUserInfo {
  displayName?: string;
  emailAddress?: string;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: number; // epoch ms
  scope: string;
  user?: GoogleUserInfo;
}

export function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
}

export function isDemoEnabled(): boolean {
  const raw = (import.meta.env.VITE_ENABLE_DEMO ?? 'true').trim().toLowerCase();
  return raw !== 'false' && raw !== '0';
}

export function hasGoogleClientId(): boolean {
  return getGoogleClientId().length > 0;
}

export function isSessionExpired(session: AuthSession | null, bufferMs = 30_000): boolean {
  if (!session || !session.accessToken) return true;
  return Date.now() >= session.expiresAt - bufferMs;
}

export function saveSession(session: AuthSession): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
  }
}

export function loadSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.accessToken || typeof parsed.expiresAt !== 'number') {
      clearSession();
      return null;
    }
    if (isSessionExpired(parsed)) {
      clearSession();
      return null;
    }
    return parsed;
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
  }
}

export function waitForGoogleIdentity(timeoutMs = 8000): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        window.clearInterval(timer);
        resolve();
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(timer);
        reject(
          new Error(
            'Google Sign-In library could not load. Check your internet connection or ad blocker and try again.',
          ),
        );
      }
    }, 100);
  });
}

export async function fetchDriveUserInfo(accessToken: string): Promise<GoogleUserInfo | undefined> {
  try {
    const response = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
    if (!response.ok) return undefined;
    const data = (await response.json()) as { user?: GoogleUserInfo };
    if (!data.user) return undefined;
    return {
      displayName: data.user.displayName,
      emailAddress: data.user.emailAddress,
    };
  } catch {
    return undefined;
  }
}

export async function signInWithGoogle(options?: { prompt?: string }): Promise<AuthSession> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error(
      'Missing VITE_GOOGLE_CLIENT_ID. Add your OAuth 2.0 Web Client ID to your .env file and restart the dev server.',
    );
  }

  await waitForGoogleIdentity();
  const oauth2 = window.google!.accounts.oauth2;

  const tokenResult = await new Promise<{ accessToken: string; expiresIn: number; scope: string }>(
    (resolve, reject) => {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_FILE_SCOPE,
        callback: (response) => {
          if (response.error) {
            reject(new Error(response.error_description || response.error));
            return;
          }
          if (!response.access_token) {
            reject(new Error('Google did not return an access token. Please try again.'));
            return;
          }
          resolve({
            accessToken: response.access_token,
            expiresIn: typeof response.expires_in === 'number' ? response.expires_in : 3600,
            scope: response.scope || DRIVE_FILE_SCOPE,
          });
        },
        error_callback: (error) => {
          reject(new Error(error?.message || 'Google Sign-In popup was closed or blocked.'));
        },
      });

      tokenClient.requestAccessToken({ prompt: options?.prompt ?? 'select_account' });
    },
  );

  const user = await fetchDriveUserInfo(tokenResult.accessToken);
  const session: AuthSession = {
    accessToken: tokenResult.accessToken,
    expiresAt: Date.now() + tokenResult.expiresIn * 1000,
    scope: tokenResult.scope,
    user,
  };
  saveSession(session);
  return session;
}

export function revokeGoogleSession(session: AuthSession | null): Promise<void> {
  clearSession();
  if (!session?.accessToken || !window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    window.google!.accounts.oauth2.revoke(session.accessToken, () => resolve());
  });
}

export function formatTimeRemaining(expiresAt: number, now = Date.now()): string {
  const remainingMs = Math.max(0, expiresAt - now);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}
