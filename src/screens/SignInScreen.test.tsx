import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('Step 1 Sign-In & Sample Preview', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders header with Abdullah Al Noman, department, and university', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Abdullah Al Noman' })).toBeInTheDocument();
    expect(
      screen.getByText('Computer Science and Engineering, Comilla University'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Every paper leaves a question open\./i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/only access files it creates or you open with it/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Literature Review Tracker · Abdullah Al Noman/i),
    ).not.toBeInTheDocument();
  });

  it('warns and disables Google button when Client ID is missing', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    render(<App />);
    expect(screen.getByText(/Google Client ID not configured yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in with Google/i })).toBeDisabled();
  });

  it('opens clearly labeled Sample Preview mode and exits cleanly', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));

    expect(
      screen.getByText('Sample Preview (never saved to Drive)'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Sample Preview Mode — Sample data only/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My Papers' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Exit Preview/i }));
    expect(
      screen.getByRole('heading', { name: /Every paper leaves a question open\./i }),
    ).toBeInTheDocument();
  });

  it('hides Sample Preview button when VITE_ENABLE_DEMO=false', () => {
    vi.stubEnv('VITE_ENABLE_DEMO', 'false');
    render(<App />);
    expect(
      screen.queryByRole('button', { name: /View sample papers/i }),
    ).not.toBeInTheDocument();
  });

  it('shows Privacy policy modal on Sign in click and continues only after Confirm', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com');
    const requestAccessToken = vi.fn();
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn(() => ({ requestAccessToken })),
          revoke: vi.fn(),
        },
      },
    };

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Sign in with Google/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Privacy policy' })).toBeInTheDocument();
    expect(requestAccessToken).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requestAccessToken).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Sign in with Google/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & sign in/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(requestAccessToken).toHaveBeenCalledTimes(1));
    delete window.google;
  });
});
