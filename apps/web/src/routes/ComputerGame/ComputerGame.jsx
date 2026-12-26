import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { GameScreen } from '../../components/GameScreen/GameScreen.jsx';
import { createEngine } from '../../engine/engine.js';
import { hasSavedComputerGame } from '../../game/saved-computer-game/storage.js';
import { restoreComputerGame } from '../../game/sources/computer/restore.js';
import { useComputerGame } from '../../game/sources/computer/useComputerGame.js';
import { GAME_MODES } from '../../history/constants.js';
import { useGameKeeping } from '../../history/hooks/useGameKeeping/useGameKeeping.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import { readComputerGameSettings } from './utils.js';

/**
 * @typedef {object} ComputerGameProps
 * @property {(params: { level: number }) => import('../../engine/engine.js').Engine} [startEngine]
 *   Starts the engine of the computer: Stockfish in a Web Worker by default, a fake one in tests.
 */

/**
 * @typedef {object} ComputerGameVisitProps
 * @property {unknown} [settingsState] The state of the history, which may hold the settings.
 * @property {ComputerGameProps['startEngine']} [startEngine] Starts the engine of the computer.
 */

/**
 * @typedef {object} ComputerGameSessionProps
 * @property {number} level The level of the computer. Required: there is no game without it.
 * @property {'white' | 'black'} playerColor The side of the player. Required, for the same reason.
 * @property {import('../../game/sources/utils.js').GameSession} [session] The kept game to go on
 *   with, a new one without it.
 * @property {ComputerGameProps['startEngine']} [startEngine] Starts the engine of the computer.
 */

/**
 * One game against the computer on the game screen, from its settings to its end, when it goes to
 * the account of a signed-in player.
 *
 * @param {ComputerGameSessionProps} props
 */
function ComputerGameSession({ level, playerColor, session, startEngine = createEngine }) {
  const source = useComputerGame({ level, playerColor, initialSession: session, startEngine });
  const { id, view } = source;
  useGameKeeping({ id, mode: GAME_MODES.computer, view, level, playerColor });
  return <GameScreen source={source} />;
}

/**
 * One visit of the screen: it reads the kept game once, as it opens, then plays the game it found
 * or the one that the settings ask for, or goes to the settings.
 *
 * @param {ComputerGameVisitProps} props
 */
function ComputerGameVisit({ settingsState, startEngine }) {
  const [opening] = useState(() => {
    const restoredGame = restoreComputerGame();
    if (restoredGame) return restoredGame;
    // A kept text that is no game gives none back: the player chooses again.
    return hasSavedComputerGame() ? null : readComputerGameSettings(settingsState);
  });
  if (opening === null) return <Navigate to={ROUTE_PATHS.computerSettings} replace />;
  return <ComputerGameSession {...opening} startEngine={startEngine} />;
}

/**
 * The game against the computer, at `/partie/ordinateur`: the game screen of #294 on the source of
 * the computer. It opens the game that `localStorage` keeps, at its own level and side, so that a
 * reload or a later visit gives it back (#495); without one, it starts a game at the level and on
 * the side that the settings put in the state of the history, after they forgot the kept one. A
 * visit with neither, such as a shared link, or with a kept game that cannot be read, goes to the
 * settings in place of this entry of the history, so that the player chooses first (#346). It names
 * its document « Partie contre l'ordinateur », and needs a router and a `QueryClientProvider` around
 * it, as `App` gives.
 *
 * @param {ComputerGameProps} props
 */
export function ComputerGame({ startEngine }) {
  useDocumentTitle(SCREEN_NAMES.computerGame);
  const location = useLocation();
  return (
    <ComputerGameVisit
      key={location.key}
      settingsState={location.state}
      startEngine={startEngine}
    />
  );
}
