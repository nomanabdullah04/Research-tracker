import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('Step 2 My Papers (Sample Preview Mode)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads sample papers without ever calling fetch (Google Drive)', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));

    expect(screen.getByRole('heading', { name: 'My Papers' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /BanglaBERT/i })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('filters by search query (English & Bangla), year, and decision', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));

    const search = screen.getByLabelText('Search papers');
    fireEvent.change(search, { target: { value: 'বাংলা আঞ্চলিক' } });
    expect(screen.getByRole('heading', { name: /BanglaBERT/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Rice Leaf Diseases/i })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter by decision'), { target: { value: 'Maybe' } });
    expect(screen.getByRole('heading', { name: /Rice Leaf Diseases/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /BanglaBERT/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by decision'), { target: { value: 'ALL' } });
    fireEvent.change(screen.getByLabelText('Filter by year'), { target: { value: '2025' } });
    expect(
      screen.getByRole('heading', { name: /Explainable Federated Learning/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /BanglaBERT/i })).not.toBeInTheDocument();
  });

  it('adds a paper and confirms before deleting', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));

    fireEvent.click(screen.getByRole('button', { name: /^Add Paper$/i }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Title$/i), {
      target: { value: 'My Brand New Study' },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Year$/i), { target: { value: '2026' } });
    expect(within(dialog).queryByText(/Saved as raw text/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/Date added/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/My idea/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Work on it\?/i)).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /^Save paper$/i }));

    expect(screen.getByRole('heading', { name: 'My Brand New Study' })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[0]);
    expect(screen.getByText(/Delete this paper\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.getByRole('heading', { name: 'My Brand New Study' })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Yes, Delete/i }));
    expect(screen.queryByRole('heading', { name: 'My Brand New Study' })).not.toBeInTheDocument();
  });
});
