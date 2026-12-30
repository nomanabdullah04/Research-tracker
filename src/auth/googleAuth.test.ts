import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AuthSession,
  clearSession,
  DRIVE_FILE_SCOPE,
  formatTimeRemaining,
  isSessionExpired,
  loadSession,
  revokeGoogleSession,
  saveSession,
  signInWithGoogle,
} from './googleAuth';

describe('googleAuth', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete window.google;
    clearSession();
  });

  it('requests ONLY the drive.file scope', async () => {
    const initSpy = vi.fn((config) => ({
      requestAccessToken: () => {
        config.callback({
          access_token: 'mock-access-token',
          expires_in: 3600,
          scope: DRIVE_FILE_SCOPE,
        });
      },
    }));

    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: initSpy,
          revoke: vi.fn((_token, done) => done?.()),
        },
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: { displayName: 'Abdullah Al Noman', emailAddress: 'noman@example.com' },
        }),
      }),
    );

    const session = await signInWithGoogle();

    expect(initSpy).toHaveBeenCalledTimes(1);
    const passedConfig = initSpy.mock.calls[0][0];
    expect(passedConfig.client_id).toBe('test-client-id.apps.googleusercontent.com');
    expect(passedConfig.scope).toBe('https://www.googleapis.com/auth/drive.file');
    expect('client_secret' in passedConfig).toBe(false);
    expect(session.accessToken).toBe('mock-access-token');
    expect(session.user?.displayName).toBe('Abdullah Al Noman');
    expect(loadSession()?.accessToken).toBe('mock-access-token');
  });

  it('fails clearly when VITE_GOOGLE_CLIENT_ID is missing', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    await expect(signInWithGoogle()).rejects.toThrow(/VITE_GOOGLE_CLIENT_ID/);
  });

  it('detects expired sessions and clears them on load', () => {
    const expired: AuthSession = {
      accessToken: 'old-token',
      expiresAt: Date.now() - 1000,
      scope: DRIVE_FILE_SCOPE,
    };
    saveSession(expired);
    expect(isSessionExpired(expired)).toBe(true);
    expect(loadSession()).toBeNull();
  });

  it('revokes token and clears storage on sign out', async () => {
    const revokeSpy = vi.fn((_token: string, done?: () => void) => done?.());
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn(),
          revoke: revokeSpy,
        },
      },
    };

    const session: AuthSession = {
      accessToken: 'active-token',
      expiresAt: Date.now() + 600_000,
      scope: DRIVE_FILE_SCOPE,
    };
    saveSession(session);
    await revokeGoogleSession(session);

    expect(revokeSpy).toHaveBeenCalledWith('active-token', expect.any(Function));
    expect(loadSession()).toBeNull();
  });

  it('formats remaining token time nicely', () => {
    const now = 1_000_000;
    expect(formatTimeRemaining(now + 125_000, now)).toBe('2m 05s');
    expect(formatTimeRemaining(now - 5_000, now)).toBe('0m 00s');
  });
});
