import { getOpponent } from '@chess/rules';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createEngine } from '../../../engine/engine.js';
import { ROUTE_PATHS } from '../../../routes/constants.js';
import { formatLevel } from '../../levels/utils.js';
import { createGame, playMove, playUciMove } from '../../moves/utils.js';
import { readGameView, readResignationView } from '../../view/utils.js';
import { COMPUTER_TEXTS } from './constants.js';
import { getComputerEnding, getComputerPlayers, getComputerStatus } from './utils.js';

/**
 * @typedef {object} ComputerSession
 * @property {import('@chess/rules').Chessboard} game The game, which each move changes in place.
 * @property {import('../../types.js').GameView} view What the screen shows of it.
 */

/**
 * @typedef {object} ComputerGameParams
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player; the computer plays the other.
 * @property {(params: { level: number }) => import('../../../engine/engine.js').Engine}
 *   [startEngine] Starts the engine of the computer: Stockfish in a Web Worker by default.
 */

/**
 * Starts a session on a new game.
 *
 * @returns {ComputerSession} The session.
 */
function createSession() {
  const game = createGame();
  return { game, view: readGameView({ game, moves: [] }) };
}

/**
 * The source of a game against the computer: the player's moves go through the rules of
 * `@chess/rules`, and the computer's replies come from the engine, which runs in a Web Worker at
 * the strength of the level. While the computer thinks, the board takes no move and the panel says
 * so; the buttons stay active, and the player may resign at any time. A new game and a
 * resignation give up the search under way, and leaving the screen stops the engine. The game is
 * not kept over a reload.
 *
 * @param {ComputerGameParams} params
 * @returns {import('../../types.js').GameSource} The source, for the game screen.
 */
export function useComputerGame({ level, playerColor, startEngine = createEngine }) {
  const [{ game, view }, setSession] = useState(createSession);
  const [replyTimeMs, setReplyTimeMs] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  /** @type {import('react').RefObject<import('../../../engine/engine.js').Engine | null>} */
  const engineRef = useRef(null);

  useEffect(() => {
    const engine = startEngine({ level });
    engineRef.current = engine;
    return () => {
      engine.terminate();
      engineRef.current = null;
    };
  }, [level, startEngine]);

  const computerColor = getOpponent(playerColor);
  const isComputerTurn = !view.isOver && view.turn === computerColor;
  const isPlayerTurn = !view.isOver && view.turn === playerColor;

  useEffect(() => {
    const engine = engineRef.current;
    const mustThink = isComputerTurn && !hasFailed && engine !== null;
    if (!mustThink) return undefined;

    let isCurrent = true;
    const startedAt = performance.now();
    engine.findMove(view.moves.map(({ uci }) => uci)).then(
      (uci) => {
        if (!isCurrent) return;
        const played = playUciMove({ game, uci, ply: view.moves.length + 1 });
        if (!played) {
          setHasFailed(true);
          return;
        }
        setSession({ game, view: readGameView({ game, moves: [...view.moves, played] }) });
        setReplyTimeMs(performance.now() - startedAt);
      },
      () => {
        if (isCurrent) setHasFailed(true);
      }
    );
    return () => {
      isCurrent = false;
      engine.cancel();
    };
  }, [game, view, isComputerTurn, hasFailed, level]);

  const play = useCallback(
    /** @param {import('../../types.js').MoveRequest} move */
    ({ from, to, promotion }) => {
      if (!isPlayerTurn) return false;
      const played = playMove({ game, from, to, promotion, ply: view.moves.length + 1 });
      if (!played) return false;
      setSession({ game, view: readGameView({ game, moves: [...view.moves, played] }) });
      return true;
    },
    [game, view, isPlayerTurn]
  );

  // The player may give up while the computer thinks: the search under way stops with the game
  // (deviation #370).
  const resign = useCallback(() => {
    if (view.isOver) return false;
    setSession({ game, view: readResignationView({ view, color: playerColor }) });
    return true;
  }, [game, view, playerColor]);

  const startNewGame = useCallback(() => {
    setSession(createSession());
    setReplyTimeMs(null);
  }, []);

  return useMemo(() => {
    const ending = getComputerEnding({ view, playerColor, level });
    return {
      view,
      title: COMPUTER_TEXTS.title,
      timeControl: formatLevel(level),
      settingsPath: ROUTE_PATHS.computerSettings,
      perspective: playerColor,
      // As the local game, it needs no network, but the page cannot reload without one until the
      // app has a service worker (deviation #312).
      isOfflineCapable: false,
      players: getComputerPlayers({ playerColor, level }),
      playableColor: isPlayerTurn ? playerColor : null,
      status: getComputerStatus({ view, ending, playerColor, replyTimeMs, hasFailed }),
      ending,
      canFlipEachTurn: false,
      canResign: !view.isOver,
      resignationText: COMPUTER_TEXTS.resignationNotice,
      play,
      resign,
      startNewGame,
    };
  }, [view, level, playerColor, isPlayerTurn, replyTimeMs, hasFailed, play, resign, startNewGame]);
}
