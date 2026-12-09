import { useCallback, useMemo, useState } from 'react';
import { createGame, playMove, replayMoves } from '../../moves/utils.js';
import { clearSavedMoves, readSavedMoves, saveMoves } from '../../saved-game/storage.js';
import { readGameView } from '../../view/utils.js';
import { LOCAL_GAME_INFO, LOCAL_PLAYERS } from './constants.js';
import { getLocalEnding, getLocalStatus } from './utils.js';

/**
 * @typedef {object} LocalSession
 * @property {import('@chess/rules').Chessboard} game The game, which `play` changes in place.
 * @property {import('../../types.js').GameView} view What the screen shows of it.
 */

/**
 * Starts a session on a new game.
 *
 * @returns {LocalSession} The session.
 */
function createSession() {
  const game = createGame();
  return { game, view: readGameView({ game, moves: [] }) };
}

/**
 * Starts a session on the game that `localStorage` keeps, or on a new game when it keeps none or
 * keeps one that is unreadable or illegal.
 *
 * @returns {LocalSession} The session.
 */
function restoreSession() {
  const replayed = replayMoves(readSavedMoves());
  if (!replayed) return createSession();
  return { game: replayed.game, view: readGameView(replayed) };
}

/**
 * The source of a local game, two players on one screen: the rules of `@chess/rules` alone,
 * without network. It finds the game in progress after a reload, keeps each move in
 * `localStorage`, under the key of the current page, and forgets it on a new game.
 *
 * @returns {import('../../types.js').GameSource} The source, for the game screen.
 */
export function useLocalGame() {
  const [{ game, view }, setSession] = useState(restoreSession);

  const play = useCallback(
    /** @param {import('../../types.js').MoveRequest} move */
    ({ from, to, promotion }) => {
      const played = playMove({ game, from, to, promotion, ply: view.moves.length + 1 });
      if (!played) return false;
      const moves = [...view.moves, played];
      saveMoves(moves.map(({ uci }) => uci));
      setSession({ game, view: readGameView({ game, moves }) });
      return true;
    },
    [game, view]
  );

  const startNewGame = useCallback(() => {
    clearSavedMoves();
    setSession(createSession());
  }, []);

  return useMemo(() => {
    const ending = getLocalEnding(view);
    return {
      view,
      ...LOCAL_GAME_INFO,
      // The local game needs no network, but the page cannot reload without one until the app has
      // a service worker: the screen says nothing of it until then (deviation #312).
      isOfflineCapable: false,
      settingsPath: null,
      // Both players share the screen: white at the bottom, unless they turn the board.
      perspective: 'white',
      players: LOCAL_PLAYERS,
      playableColor: view.isOver ? null : view.turn,
      status: getLocalStatus({ view, ending }),
      ending,
      canFlipEachTurn: true,
      play,
      startNewGame,
    };
  }, [view, play, startNewGame]);
}
