import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAccountSession } from '../../../../account/hooks/useAccountSession/useAccountSession.js';
import { CONFIRMATION_RESULTS } from './constants.js';
import { readConfirmationResult, withoutConfirmationParams } from './utils.js';

/**
 * Reads the link of the confirmation e-mail that opened the home. A confirmed address signs the
 * player in, since Better Auth starts a session when it confirms one, so the hook starts the
 * session of the app too. It keeps what it read, then takes the parameters out of the address, so
 * that a reload never says it again.
 *
 * @returns {'none' | 'confirmed' | 'failed'} One of `CONFIRMATION_RESULTS`.
 */
export function useConfirmationLink() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result] = useState(() => readConfirmationResult(searchParams));
  const { startSession } = useAccountSession();
  const hasLinkParams = readConfirmationResult(searchParams) !== CONFIRMATION_RESULTS.none;

  useEffect(() => {
    if (result === CONFIRMATION_RESULTS.confirmed) startSession();
  }, [result, startSession]);

  useEffect(() => {
    if (!hasLinkParams) return;
    setSearchParams((params) => withoutConfirmationParams(params), { replace: true });
  }, [hasLinkParams, setSearchParams]);

  return result;
}
