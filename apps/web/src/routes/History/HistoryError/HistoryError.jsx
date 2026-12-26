import { getAccountErrorMessage } from '../../../account/utils.js';
import { FormBanner } from '../../../components/FormBanner/FormBanner.jsx';
import { HISTORY_TEXTS } from '../constants.js';
import './HistoryError.css';

/**
 * @typedef {object} HistoryErrorProps
 * @property {Error} error Why the games did not come.
 * @property {() => unknown} onRetry What « Réessayer » does: reads them again.
 */

/**
 * What the history shows when the server does not give the games: why, and « Réessayer ». No artboard
 * draws this state: it takes the banner of the forms and a button (deviation of #496).
 *
 * @param {HistoryErrorProps} props
 */
export function HistoryError({ error, onRetry }) {
  return (
    <div className="history-error">
      <FormBanner>{getAccountErrorMessage(error)}</FormBanner>
      <button type="button" className="ec-btn ec-btn--secondary" onClick={() => onRetry()}>
        {HISTORY_TEXTS.retry}
      </button>
    </div>
  );
}
