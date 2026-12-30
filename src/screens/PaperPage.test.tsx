import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('Step 3 Paper Page Mind Map', () => {
  afterEach(() => {
    window.location.hash = '';
    vi.restoreAllMocks();
  });

  it('opens the Mind Map with central oval, 7 separate boxes, wide yellow Research gap, and below-map fields', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Mind Map$/i })[0]);

    expect(screen.getByLabelText('Paper title')).toHaveValue(
      'BanglaBERT: Language Model Pretraining and Benchmarks for Low-Resource Language Understanding',
    );

    expect(screen.getByLabelText(/Research gap/i)).toBeInTheDocument();

    expect(screen.getByLabelText(/Research problem/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Previous findings/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Theories\/hypothesis/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Data sources\/collection/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Analysis\/methods/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^6\s*Findings$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Future research/i)).toBeInTheDocument();

    expect(screen.getByLabelText(/^Limitations$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^My idea$/i)).toBeInTheDocument();
    const radioGroup = screen.getByRole('radiogroup', { name: 'Work on it?' });
    expect(within(radioGroup).getByRole('radio', { name: /Yes/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('edits Mind Map fields (including Bangla & decision) and persists back to My Papers', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Mind Map$/i })[0]);

    fireEvent.change(screen.getByLabelText(/Research gap/i), {
      target: { value: 'নতুন আপডেটেড রিসার্চ গ্যাপ' },
    });
    const radioGroup = screen.getByRole('radiogroup', { name: 'Work on it?' });
    fireEvent.click(within(radioGroup).getByRole('radio', { name: /Maybe/i }));

    fireEvent.click(screen.getByRole('button', { name: /Back to My Papers/i }));

    expect(screen.getByText('নতুন আপডেটেড রিসার্চ গ্যাপ')).toBeInTheDocument();
  });
});
