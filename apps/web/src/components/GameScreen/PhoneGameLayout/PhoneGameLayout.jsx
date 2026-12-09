import { useState } from 'react';
import { MOVE_LIST_TEXTS } from '../../MoveList/constants.js';
import { MoveList } from '../../MoveList/MoveList.jsx';
import { Sheet } from '../../Sheet/Sheet.jsx';
import { GameActionBar } from '../GameActionBar/GameActionBar.jsx';
import { GameTitle } from '../GameTitle/GameTitle.jsx';
import { MobileGamePanel } from '../MobileGamePanel/MobileGamePanel.jsx';
import './PhoneGameLayout.css';

/**
 * @typedef {object} PhoneGameLayoutProps
 * @property {string} [title] The title of the game, first on the screen.
 * @property {string} [timeControl] Its time control, after the title.
 * @property {string | null} [settingsPath] The path of the settings of the game, which « Changer »
 *   opens after the time control; no link without it.
 * @property {import('react').ReactNode} [board] The board between the strips of its players.
 * @property {import('react').ReactNode} [endCard] The card of the end of the game, shown in place
 *   of the panel under the board when given.
 * @property {import('../MobileGamePanel/MobileGamePanel.jsx').MobileGamePanelProps} [panel] What
 *   the panel under the board shows, but the opening of the moves, which the layout handles.
 * @property {import('../hooks/useGameActions/useGameActions.js').GameActions} [actions] What
 *   « Annuler », « Nulle » and « Abandon » of the action bar may do, and do.
 * @property {() => void} [onFlip] Called by « Retourner » of the action bar.
 * @property {import('react').ReactNode} [children] What the screen lays over the page, such as the
 *   promotion sheet and the live region.
 */

/**
 * The game screen of a phone, as the "Mobile partie" artboard lays it out: the title of the game,
 * the board, the status and the moves on one line each, then the action bar at the bottom of the
 * window, with « Annuler », « Nulle » and « Abandon » of a game on one screen. The line of the
 * moves and « Coups » of the bar open every move in a sheet, which gives the focus back to them
 * once closed.
 *
 * @param {PhoneGameLayoutProps} props
 */
export function PhoneGameLayout({
  title = '',
  timeControl = '',
  settingsPath = null,
  board = null,
  endCard = null,
  panel = {},
  actions = {},
  onFlip,
  children = null,
}) {
  const [isMoveSheetOpen, setIsMoveSheetOpen] = useState(false);
  const openMoveSheet = () => setIsMoveSheetOpen(true);
  const hasEndCard = Boolean(endCard);

  return (
    <main className="phone-game-layout">
      <div className="phone-game-layout__body">
        <GameTitle
          title={title}
          timeControl={timeControl}
          settingsPath={settingsPath}
          isProminent
        />
        {board}
        <aside className="phone-game-layout__panel">
          {hasEndCard ? endCard : <MobileGamePanel {...panel} onShowMoves={openMoveSheet} />}
        </aside>
      </div>
      <GameActionBar {...actions} onShowMoves={openMoveSheet} onFlip={onFlip} />
      {isMoveSheetOpen && (
        <Sheet title={MOVE_LIST_TEXTS.title} onClose={() => setIsMoveSheetOpen(false)}>
          <MoveList moves={panel?.moves} isInSheet />
        </Sheet>
      )}
      {children}
    </main>
  );
}
