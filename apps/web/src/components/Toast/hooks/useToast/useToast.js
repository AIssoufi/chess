import { useCallback, useEffect, useRef, useState } from 'react';
import { TOAST_DURATION_MS } from '../../constants.js';

/**
 * @typedef {object} ToastRequest
 * @property {string} message The text of the toast.
 * @property {'ok' | 'error'} [tone] Its tone, a confirmation without it.
 */

/**
 * @typedef {object} ToastState
 * @property {import('../../Toast.jsx').ToastMessage | null} toast The toast to show, `null` once
 *   its time is over.
 * @property {(request: ToastRequest) => void} showToast Shows a toast in place of the one shown,
 *   for the whole time of a toast again.
 */

/**
 * Keeps the toast of a screen: each toast shows for `durationMs`, and a new one takes the place of
 * the one shown, with a new id, so that screen readers read it even when its text is the same.
 *
 * @param {object} [params]
 * @param {number} [params.durationMs] How long a toast stays, 4 seconds by default; a value that
 *   is not a positive number takes the default.
 * @returns {ToastState} The toast and the function that shows one.
 */
export function useToast({ durationMs = TOAST_DURATION_MS } = {}) {
  const [toast, setToast] = useState(null);
  const nextIdRef = useRef(1);
  const isValidDuration = Number.isFinite(durationMs) && durationMs > 0;
  const shownDurationMs = isValidDuration ? durationMs : TOAST_DURATION_MS;

  const showToast = useCallback(({ message, tone } = {}) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setToast({ id, message: typeof message === 'string' ? message : '', tone });
  }, []);

  useEffect(() => {
    if (toast === null) return undefined;
    const timer = setTimeout(() => setToast(null), shownDurationMs);
    return () => clearTimeout(timer);
  }, [toast, shownDurationMs]);

  return { toast, showToast };
}
