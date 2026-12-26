import { useState } from 'react';
import { getAccountErrorMessage } from '../../../account/utils.js';
import { FormBanner } from '../../../components/FormBanner/FormBanner.jsx';
import { fillText } from '../../../game/labels/utils.js';
import { COLUMN_LABELS, HISTORY_TEXTS } from '../constants.js';
import { describeGame } from '../utils/games.js';
import { getPagesView } from '../utils/pages.js';
import { BADGE_CLASSES } from './constants.js';
import './GameTable.css';

/**
 * @typedef {object} GameTableProps
 * @property {import('../../../history/hooks/useGameHistory/useGameHistory.js').GameHistory} history
 *   The games read so far, one page at least, and what reads the next ones.
 * @property {string} labelledBy The id of the heading that names the table.
 */

/**
 * The history on a computer, after « Historique »: a table of ten games a page, the last to end
 * first, with « Précédent » and « Suivant » under it once there are several pages. « Suivant » reads
 * the next page when it is not there yet, and the page before stays until it comes; when it does
 * not come, a message says why and « Suivant » asks again. A button that can do nothing keeps the
 * focus that pressed it, hence `aria-disabled`.
 *
 * @param {GameTableProps} props
 */
export function GameTable({ history, labelledBy }) {
  const { pages, total, readAt, hasMore, isLoadingMore, moreError, loadMore } = history;
  const [wantedIndex, setWantedIndex] = useState(0);
  const { shownIndex, pageCount, hasPrevious, hasNext, isNextLoaded } = getPagesView({
    wantedIndex,
    loadedCount: pages.length,
    total,
    hasMore,
  });
  const rows = pages[shownIndex].map((game) => describeGame({ game, now: readAt }));

  const showPrevious = () => {
    if (hasPrevious) setWantedIndex(shownIndex - 1);
  };
  const showNext = () => {
    if (!hasNext) return;
    setWantedIndex(shownIndex + 1);
    if (!isNextLoaded) loadMore();
  };

  return (
    <div className="game-table" aria-busy={isLoadingMore || undefined}>
      <div className="game-table__scroller">
        <table className="game-table__table" aria-labelledby={labelledBy}>
          <thead>
            <tr>
              {Object.entries(COLUMN_LABELS).map(([column, label]) => (
                <th key={column} className="game-table__header" scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="game-table__row">
                <td className="game-table__cell">
                  <span className={`ec-badge ${BADGE_CLASSES[row.result]}`}>{row.resultLabel}</span>
                </td>
                <td className="game-table__cell game-table__cell--opponent">{row.opponent}</td>
                <td className="game-table__cell">{row.mode}</td>
                <td className="game-table__cell">{row.ending}</td>
                <td className="game-table__cell game-table__cell--date">
                  <time dateTime={row.endedAt}>{row.day}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="game-table__footer">
          <p className="game-table__page" role="status">
            {fillText({
              text: HISTORY_TEXTS.page,
              values: { page: shownIndex + 1, count: pageCount },
            })}
          </p>
          <div className="game-table__buttons">
            <button
              type="button"
              className="ec-btn ec-btn--secondary ec-btn--sm game-table__button"
              aria-disabled={hasPrevious ? undefined : 'true'}
              onClick={showPrevious}
            >
              {HISTORY_TEXTS.previous}
            </button>
            <button
              type="button"
              className="ec-btn ec-btn--secondary ec-btn--sm game-table__button"
              aria-disabled={hasNext ? undefined : 'true'}
              onClick={showNext}
            >
              {HISTORY_TEXTS.next}
            </button>
          </div>
        </div>
      )}
      {moreError !== null && (
        <div className="game-table__error">
          <FormBanner>{getAccountErrorMessage(moreError)}</FormBanner>
        </div>
      )}
    </div>
  );
}
