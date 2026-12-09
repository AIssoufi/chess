import { Link } from 'react-router';
import { ROUTE_PATHS, SCREEN_NAMES } from '../../../routes/constants.js';
import { LogoMark } from '../../LogoMark/LogoMark.jsx';
import { MoveList } from '../../MoveList/MoveList.jsx';
import { VisuallyHidden } from '../../VisuallyHidden/VisuallyHidden.jsx';
import { BOARD_SECTION_LABEL } from '../constants.js';
import { GameActionBar } from '../GameActionBar/GameActionBar.jsx';
import { GameStatus } from '../GameStatus/GameStatus.jsx';
import './LandscapeGameLayout.css';

/**
 * @typedef {object} LandscapeGamePanel
 * @property {import('../../../game/types.js').GameStatus} [status] What the line of the status
 *   says about the game.
 * @property {boolean} [isOver] Whether the game is over, which stops the dot of the turn.
 * @property {readonly import('../../../game/types.js').PlayedMove[]} [moves] The moves played.
 * @property {number} [shownPly] The number of the move whose position the board shows, from 1;
 *   the last move without it.
 * @property {(ply: number) => void} [onShowMove] Called with the number of the move to show, from
 *   the move list.
 * @property {boolean} [focusesShownMove] Whether the move shown takes the focus, once « Revoir »
 *   has opened the review of a finished game.
 */

/**
 * @typedef {object} LandscapeGameLayoutProps
 * @property {string} [title] The title of the game, the heading of the screen, which screen
 *   readers read alone.
 * @property {import('react').ReactNode} [board] The board, on the left.
 * @property {import('react').ReactNode} [topStrip] The strip of the player at the top of the
 *   board, under the logo.
 * @property {import('react').ReactNode} [bottomStrip] The strip of the player at the bottom of
 *   the board, above the action bar.
 * @property {LandscapeGamePanel} [panel] What the column says about the game: its status and its
 *   moves.
 * @property {import('../hooks/useGameActions/useGameActions.js').GameActions} [actions] What
 *   « Annuler », « Nulle » and « Abandon » of the action bar may do, and do.
 * @property {() => void} [onFlip] Called by « Retourner » of the action bar.
 * @property {import('react').Ref<HTMLElement>} [rootRef] Receives the screen, which holds the
 *   strips of the players, where a piece taken flies to.
 * @property {import('react').ReactNode} [children] What the screen lays over the page, such as the
 *   live region and the layers of the effects.
 */

/**
 * The game screen of a phone held sideways (deviation #391), without the header of the app: the
 * board on the left, square, as high as the screen leaves it, and on the right a column that takes
 * the rest of the width. The column holds, from the top, the mark of the logo, which leads home
 * and which screen readers call « Accueil », the strip of the player at the top of the board, the
 * line of the status, the move list, which scrolls alone, the strip of the player at the bottom
 * of the board, then the action bar of a phone, without « Coups », since the moves stand above
 * it. The promotion, the modals and the end of game card open over the board, as on a desktop.
 * It needs a router around it, for the link of the logo.
 *
 * @param {LandscapeGameLayoutProps} props
 */
export function LandscapeGameLayout({
  title = '',
  board = null,
  topStrip = null,
  bottomStrip = null,
  panel = {},
  actions = {},
  onFlip,
  rootRef,
  children = null,
}) {
  return (
    <main className="landscape-game-layout" ref={rootRef}>
      <VisuallyHidden as="h1">{title}</VisuallyHidden>
      <section className="landscape-game-layout__board" aria-label={BOARD_SECTION_LABEL}>
        {board}
      </section>
      <div className="landscape-game-layout__column">
        <Link
          className="landscape-game-layout__home"
          to={ROUTE_PATHS.home}
          aria-label={SCREEN_NAMES.home}
        >
          <LogoMark />
        </Link>
        {topStrip}
        <GameStatus status={panel?.status} isOver={panel?.isOver} isCompact />
        <MoveList
          moves={panel?.moves}
          shownPly={panel?.shownPly}
          onShowMove={panel?.onShowMove}
          focusesShownMove={panel?.focusesShownMove}
          isInColumn
        />
        {bottomStrip}
        <GameActionBar {...actions} onFlip={onFlip} isInColumn />
      </div>
      {children}
    </main>
  );
}
