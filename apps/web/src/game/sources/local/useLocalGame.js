import { useCallback, useMemo, useState } from 'react';
import { createGame, getUciMoves, playMove, replayMoves } from '../../moves/utils.js';
import { clearSavedGame, readSavedGame, saveGame } from '../../saved-game/storage.js';
import { readAgreedDrawView, readGameView, readResignationView } from '../../view/utils.js';
import { LOCAL_GAME_INFO, LOCAL_PLAYERS } from './constants.js';
import { getLocalEnding, getLocalResignationText, getLocalStatus } from './utils.js';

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
 * Starts a session on moves in UCI, replayed from the starting position.
 *
 * @param {unknown} moves The moves.
 * @returns {LocalSession | null} The session, or `null` when the moves are not a list of legal
 *   moves in UCI.
 */
function replaySession(moves) {
  const replayed = replayMoves(moves);
  if (!replayed) return null;
  return { game: replayed.game, view: readGameView(replayed) };
}

/**
 * Starts a session on the game that `localStorage` keeps, a draw its players agreed to and the
 * resignation of the side to play included, or on a new game when it keeps none or keeps one that
 * is unreadable or illegal.
 *
 * @returns {LocalSession} The session.
 */
function restoreSession() {
  const savedGame = readSavedGame();
  const session = replaySession(savedGame?.moves);
  if (!session) return createSession();
  const { view } = session;
  if (savedGame.isDrawAgreed) return { ...session, view: readAgreedDrawView(view) };
  if (savedGame.isResigned) {
    return { ...session, view: readResignationView({ view, color: view.turn }) };
  }
  return session;
}

/**
 * The source of a local game, two players on one screen: the rules of `@chess/rules` alone,
 * without network. It finds the game in progress after a reload, keeps each move in
 * `localStorage`, under the key of the current page, and forgets it on a new game. While the game
 * goes on, the players may take back the last move, agree to a draw, which ends it, or let the
 * side to play resign, which ends it too.
 *
 * @returns {import('../../types.js').GameSource} The source, for the game screen.
 */
export function useLocalGame() {
  const [{ game, view }, setSession] = useState(restoreSession);

  const play = useCallback(
    /** @param {import('../../types.js').MoveRequest} move */
    ({ from, to, promotion }) => {
      // A draw that the players agreed to ends the game, which the rules alone do not know.
      if (view.isOver) return false;
      const played = playMove({ game, from, to, promotion, ply: view.moves.length + 1 });
      if (!played) return false;
      const moves = [...view.moves, played];
      saveGame({ moves: getUciMoves(moves) });
      setSession({ game, view: readGameView({ game, moves }) });
      return true;
    },
    [game, view]
  );

  const canUndo = view.moves.length > 0 && !view.isOver;

  // Replaying the moves but the last one takes back a promotion, a castling and an en passant
  // capture as well as any move, with the draw rules that count the positions.
  const undo = useCallback(() => {
    if (!canUndo) return false;
    const moves = getUciMoves(view.moves.slice(0, -1));
    saveGame({ moves });
    setSession(replaySession(moves));
    return true;
  }, [canUndo, view]);

  const declareDraw = useCallback(() => {
    if (view.isOver) return false;
    saveGame({ moves: getUciMoves(view.moves), isDrawAgreed: true });
    setSession({ game, view: readAgreedDrawView(view) });
    return true;
  }, [game, view]);

  // Both players share the screen: « Abandonner » gives up the game of the side to play.
  const resign = useCallback(() => {
    if (view.isOver) return false;
    saveGame({ moves: getUciMoves(view.moves), isResigned: true });
    setSession({ game, view: readResignationView({ view, color: view.turn }) });
    return true;
  }, [game, view]);

  const startNewGame = useCallback(() => {
    clearSavedGame();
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
      canUndo,
      canDeclareDraw: !view.isOver,
      canResign: !view.isOver,
      resignationText: getLocalResignationText(view),
      play,
      undo,
      declareDraw,
      resign,
      startNewGame,
    };
  }, [view, canUndo, play, undo, declareDraw, resign, startNewGame]);
}
