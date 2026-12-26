import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountRequestError } from '../../../account/errors.js';
import { ACCOUNT_MESSAGES } from '../../../account/constants.js';
import { HistoryError } from './HistoryError.jsx';

describe('HistoryError', () => {
  it('says why the games did not come, then reads them again', () => {
    const onRetry = vi.fn();
    const error = new AccountRequestError({ code: 'ACCOUNTS_UNAVAILABLE', status: 503 });

    render(<HistoryError error={error} onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toBe(ACCOUNT_MESSAGES.server);
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(onRetry).toHaveBeenCalledExactlyOnceWith();
  });

  it('has a message for an error of any other kind', () => {
    render(<HistoryError error={new TypeError('x is undefined')} onRetry={() => {}} />);

    expect(screen.getByRole('alert').textContent).toBe(ACCOUNT_MESSAGES.server);
  });
});
