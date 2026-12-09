import { Navigate, useLocation } from 'react-router';
import { GameScreen } from '../../components/GameScreen/GameScreen.jsx';
import { createEngine } from '../../engine/engine.js';
import { useComputerGame } from '../../game/sources/computer/useComputerGame.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import { readComputerGameSettings } from './utils.js';

/**
 * @typedef {object} ComputerGameProps
 * @property {(params: { level: number }) => import('../../engine/engine.js').Engine} [startEngine]
 *   Starts the engine of the computer: Stockfish in a Web Worker by default, a fake one in tests.
 */

/**
 * @typedef {object} ComputerGameSessionProps
 * @property {number} [level] The level of the computer.
 * @property {'white' | 'black'} [playerColor] The side of the player.
 * @property {ComputerGameProps['startEngine']} [startEngine] Starts the engine of the computer.
 */

/**
 * One game against the computer on the game screen, from its settings to its end.
 *
 * @param {ComputerGameSessionProps} props
 */
function ComputerGameSession({ level, playerColor, startEngine = createEngine }) {
  return <GameScreen source={useComputerGame({ level, playerColor, startEngine })} />;
}

/**
 * The game against the computer, at `/partie/ordinateur`: the game screen of #294 on the source of
 * the computer, at the level and on the side that the settings put in the state of the history.
 * A visit without them, such as a shared link, goes to the settings in place of this entry of the
 * history, so that the player chooses first (#346); a reload keeps them, and starts a new game,
 * since the game is not kept. It names its document « Partie contre l'ordinateur », and needs a
 * router around it.
 *
 * @param {ComputerGameProps} props
 */
export function ComputerGame({ startEngine }) {
  useDocumentTitle(SCREEN_NAMES.computerGame);
  const location = useLocation();
  const settings = readComputerGameSettings(location.state);
  if (settings === null) return <Navigate to={ROUTE_PATHS.computerSettings} replace />;

  const { level, playerColor } = settings;
  return (
    <ComputerGameSession
      key={location.key}
      level={level}
      playerColor={playerColor}
      startEngine={startEngine}
    />
  );
}
