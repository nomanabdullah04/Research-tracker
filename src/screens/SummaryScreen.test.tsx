import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('Step 5 Summary Screen & Downloads', () => {
  afterEach(() => {
    window.location.hash = '';
    vi.restoreAllMocks();
  });

  it('filters Summary table to Yes, Maybe, and Yes & Maybe, and triggers print PDF', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /View sample papers/i }));
    fireEvent.click(screen.getByRole('button', { name: /Summary & Export/i }));

    expect(screen.getByRole('heading', { name: 'Summary table' })).toBeInTheDocument();

    const filterGroup = screen.getByRole('group', { name: 'Filter summary by decision' });

    fireEvent.click(within(filterGroup).getByRole('button', { name: /Yes & Maybe/i }));
    expect(screen.getByRole('button', { name: /BanglaBERT/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Rice Leaf Diseases/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /SQL Injection/i })).not.toBeInTheDocument();

    fireEvent.click(within(filterGroup).getByRole('button', { name: /^Yes\s+\d/i }));
    expect(screen.getByRole('button', { name: /BanglaBERT/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rice Leaf Diseases/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Download PDF \(A4 Landscape\)/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });
});
