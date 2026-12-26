import { VisuallyHidden } from '../../../components/VisuallyHidden/VisuallyHidden.jsx';
import { useDelay } from '../../../hooks/useDelay/useDelay.js';
import { HISTORY_TEXTS, SKELETON_DELAY_MS } from '../constants.js';
import { SKELETON_ROW_COUNT } from './constants.js';
import './HistorySkeleton.css';

/** The keys of the rows, which are all the same. */
const ROW_KEYS = Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => index);

/**
 * The history while its games are on their way, after « Historique » of "Squelettes": the shapes of
 * a few rows. It shows nothing during the first 200 ms, so that a fast answer never flashes it.
 */
export function HistorySkeleton() {
  const hasWaited = useDelay(SKELETON_DELAY_MS);
  return (
    <div className="history-skeleton" aria-busy="true">
      {hasWaited && (
        <>
          <VisuallyHidden role="status">{HISTORY_TEXTS.loading}</VisuallyHidden>
          {ROW_KEYS.map((key) => (
            <div key={key} className="history-skeleton__row" aria-hidden="true">
              <span className="ec-skeleton history-skeleton__result" />
              <span className="ec-skeleton history-skeleton__opponent" />
              <span className="ec-skeleton history-skeleton__date" />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
