import { getAccountErrorMessage } from '../../../account/utils.js';
import { FormBanner } from '../../../components/FormBanner/FormBanner.jsx';
import { fillText } from '../../../game/labels/utils.js';
import { GAMES_PER_PAGE } from '../../../history/constants.js';
import { HISTORY_TEXTS } from '../constants.js';
import { describeGame, getRowDetail } from '../utils/games.js';
import { ResultSquare } from './ResultSquare/ResultSquare.jsx';
import './GameList.css';

/**
 * @typedef {object} GameListProps
 * @property {import('../../../history/hooks/useGameHistory/useGameHistory.js').GameHistory} history
 *   The games read so far, one page at least, and what reads the next ones.
 * @property {string} labelledBy The id of the heading that names the list.
 */

/**
 * The history on a phone, after « Mobile historique »: one line per game, the last to end first, with
 * the square of its result, the opponent, the mode, the ending and the day. Under more than ten
 * games, « 10 sur 11 » tells how many are there and « Afficher 10 parties de plus » adds the next
 * ones under the others; when they do not come, a message says why and the button asks again.
 *
 * @param {GameListProps} props
 */
export function GameList({ history, labelledBy }) {
  const { pages, total, readAt, hasMore, isLoadingMore, moreError, loadMore } = history;
  const rows = pages.flat().map((game) => describeGame({ game, now: readAt }));
  const hasSeveralPages = total > GAMES_PER_PAGE;

  return (
    <div className="game-list" aria-busy={isLoadingMore || undefined}>
      <ul className="game-list__rows" aria-labelledby={labelledBy}>
        {rows.map((row) => (
          <li key={row.id} className="game-list__row">
            <ResultSquare result={row.result} label={row.resultLabel} />
            <span className="game-list__text">
              <span className="game-list__opponent">{row.opponent}</span>
              <span className="game-list__detail">{getRowDetail(row)}</span>
            </span>
            <time className="game-list__date" dateTime={row.endedAt}>
              {row.day}
            </time>
          </li>
        ))}
      </ul>
      {moreError !== null && <FormBanner>{getAccountErrorMessage(moreError)}</FormBanner>}
      {hasSeveralPages && (
        <div className="game-list__more">
          {hasMore && (
            <button type="button" className="ec-btn ec-btn--secondary" onClick={loadMore}>
              {HISTORY_TEXTS.showMore}
            </button>
          )}
          <p className="game-list__count" role="status">
            {fillText({ text: HISTORY_TEXTS.shown, values: { shown: rows.length, total } })}
          </p>
        </div>
      )}
    </div>
  );
}
