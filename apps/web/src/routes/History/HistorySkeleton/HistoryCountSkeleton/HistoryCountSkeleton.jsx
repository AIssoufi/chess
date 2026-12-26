import { useDelay } from '../../../../hooks/useDelay/useDelay.js';
import { SKELETON_DELAY_MS } from '../../constants.js';
import '../HistorySkeleton.css';

/**
 * The line of « 11 parties » while the games are on their way: a bar in its middle, once the 200 ms
 * of a skeleton are over. The line keeps its place from the start, so that nothing under it moves
 * when the bar shows, then the number. It is for the eyes only: `HistorySkeleton` tells screen
 * readers that the games are coming.
 */
export function HistoryCountSkeleton() {
  const hasWaited = useDelay(SKELETON_DELAY_MS);
  return (
    <div className="history__count history-skeleton__line" aria-hidden="true">
      {hasWaited && (
        <span className="ec-skeleton history-skeleton__bar history-skeleton__bar--count" />
      )}
    </div>
  );
}
