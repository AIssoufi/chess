import { VisuallyHidden } from '../../../components/VisuallyHidden/VisuallyHidden.jsx';
import { useDelay } from '../../../hooks/useDelay/useDelay.js';
import { COLUMN_LABELS, HISTORY_TEXTS, SKELETON_DELAY_MS } from '../constants.js';
import '../GameList/GameList.css';
import '../GameTable/GameTable.css';
import { SKELETON_ROW_COUNT } from './constants.js';
import './HistorySkeleton.css';

/** The keys of the rows, which are all the same. */
const ROW_KEYS = Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => index);

/** The columns of the table, in order: the badge of the result, then the texts. */
const COLUMNS = Object.keys(COLUMN_LABELS);
const [BADGE_COLUMN, ...TEXT_COLUMNS] = COLUMNS;

/**
 * A line as high as the text it stands for, whose font it takes from the element around it, with a
 * bar in its middle.
 *
 * @param {object} props
 * @param {string} props.shape Which bar it is, for its width: the end of the name of its class.
 * @param {boolean} [props.isSmall] Whether it stands for a smaller text, `false` by default.
 */
function BarLine({ shape, isSmall = false }) {
  const sizeClass = isSmall ? 'history-skeleton__bar--small' : '';
  return (
    <span className="history-skeleton__line">
      <span
        className={`ec-skeleton history-skeleton__bar history-skeleton__bar--${shape} ${sizeClass}`}
      />
    </span>
  );
}

/**
 * The shapes of `GameTable`, with its own classes, so that the card, the header and the rows have
 * the same heights: no footer, since nobody knows yet whether there are several pages.
 */
function TableShapes() {
  return (
    <div className="game-table" aria-hidden="true">
      <table className="game-table__table">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className="game-table__header">
                <BarLine shape={`${column}-header`} isSmall />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROW_KEYS.map((key) => (
            <tr key={key} className="game-table__row history-skeleton__row">
              <td className="game-table__cell">
                <span className="ec-badge history-skeleton__badge">
                  <BarLine shape={BADGE_COLUMN} />
                </span>
              </td>
              {TEXT_COLUMNS.map((column) => (
                <td key={column} className="game-table__cell">
                  <BarLine shape={column} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The shapes of `GameList`, with its own classes, so that the rows have the same heights. */
function ListShapes() {
  return (
    <div className="game-list" aria-hidden="true">
      <div className="game-list__rows">
        {ROW_KEYS.map((key) => (
          <div key={key} className="game-list__row history-skeleton__row">
            <span className="ec-skeleton history-skeleton__square" />
            <span className="game-list__text">
              <span className="game-list__opponent">
                <BarLine shape="opponent" />
              </span>
              <span className="game-list__detail">
                <BarLine shape="detail" isSmall />
              </span>
            </span>
            <span className="game-list__date">
              <BarLine shape="date" isSmall />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The history while its games are on their way, after « Historique » of "Squelettes, suite" (#562):
 * the shapes of a few rows, at the very place of the table of a computer or of the list of a phone,
 * so that nothing moves when the games come; `HistoryCountSkeleton` holds the line above. It shows
 * nothing during the first 200 ms, so that a fast answer never flashes it.
 *
 * @param {object} props
 * @param {boolean} props.isPhone Whether the games come in the list of a phone.
 */
export function HistorySkeleton({ isPhone }) {
  const hasWaited = useDelay(SKELETON_DELAY_MS);
  const Shapes = isPhone ? ListShapes : TableShapes;
  return (
    <div className="history-skeleton" aria-busy="true">
      {hasWaited && (
        <>
          <VisuallyHidden role="status">{HISTORY_TEXTS.loading}</VisuallyHidden>
          <Shapes />
        </>
      )}
    </div>
  );
}
