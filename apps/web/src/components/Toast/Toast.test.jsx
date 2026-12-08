import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Toast } from './Toast.jsx';

/** The toast shown, as an element of the design system. */
function getToast() {
  return document.querySelector('.ec-toast');
}

describe('Toast', () => {
  it('renders an empty live region without props', () => {
    render(<Toast />);

    expect(screen.getByRole('status').textContent).toBe('');
    expect(getToast()).toBeNull();
  });

  it('shows a confirmation after a sage dot, in its live region', () => {
    render(<Toast toast={{ id: 1, message: 'Enregistré', tone: 'ok' }} />);

    expect(screen.getByRole('status').textContent).toBe('Enregistré');
    expect(getToast().querySelector('.toast__dot--ok').getAttribute('aria-hidden')).toBe('true');
  });

  it('shows a warning after a coral dot', () => {
    render(<Toast toast={{ id: 1, message: 'Pas enregistré', tone: 'error' }} />);

    expect(getToast().querySelector('.toast__dot--error')).not.toBeNull();
    expect(getToast().querySelector('.toast__dot--ok')).toBeNull();
  });

  it.each([undefined, 'info', null])('takes the tone %j for a confirmation', (tone) => {
    render(<Toast toast={{ id: 1, message: 'Enregistré', tone }} />);

    expect(getToast().querySelector('.toast__dot--ok')).not.toBeNull();
  });

  it.each([
    ['an empty text', { id: 1, message: '' }],
    ['no text', { id: 1 }],
    ['a text that is not a string', { id: 1, message: 42 }],
    ['no toast', null],
  ])('shows nothing for %s', (_, toast) => {
    render(<Toast toast={toast} />);

    expect(getToast()).toBeNull();
    expect(screen.getByRole('status')).not.toBeNull();
  });

  it('puts a new element in the live region for a new toast of the same text', () => {
    const { rerender } = render(<Toast toast={{ id: 1, message: 'Enregistré' }} />);
    const first = getToast();

    rerender(<Toast toast={{ id: 2, message: 'Enregistré' }} />);

    expect(getToast()).not.toBe(first);
    expect(screen.getByRole('status').textContent).toBe('Enregistré');
  });

  it('keeps the same live region while toasts come and go', () => {
    const { rerender } = render(<Toast toast={{ id: 1, message: 'Enregistré' }} />);
    const region = screen.getByRole('status');

    rerender(<Toast toast={null} />);

    expect(screen.getByRole('status')).toBe(region);
  });
});
