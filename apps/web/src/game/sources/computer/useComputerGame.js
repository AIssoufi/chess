import { getOpponent } from '@chess/rules';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createEngine } from '../../../engine/engine.js';
import { GAME_OUTCOMES } from '../../constants.js';
import { ROUTE_PATHS } from '../../../routes/constants.js';
import { formatLevel } from '../../levels/utils.js';
import { getUciMoves, playMove, playUciMove } from '../../moves/utils.js';
import { saveComputerGame } from '../../saved-computer-game/storage.js';
import { readGameView, readResignationView } from '../../view/utils.js';
import { createSession, replaySession } from '../utils.js';
import { COMPUTER_TEXTS } from './constants.js';
import {
  countMovesToUndo,
  getComputerEnding,
  getComputerPlayers,
  getComputerStatus,
} from './utils.js';

/**
 * @typedef {object} ComputerGameParams
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player; the computer plays the other.
 * @property {import('../utils.js').GameSession} [initialSession] The game to go on with, such as
 *   the one kept before a reload; a new game by default.
 * @property {(params: { level: number }) => import('../../../engine/engine.js').Engine}
 *   [startEngine] Starts the engine of the computer: Stockfish in a Web Worker by default.
 */

/**
 * The source of a game against the computer: the player's moves go through the rules of
 * `@chess/rules`, and the computer's replies come from the engine, which runs in a Web Worker at
 * the strength of the level. While the computer thinks, the board takes no move and the panel says
 * so; the buttons stay active. Once the player has moved, they may take back moves, without limit,
 * since the game is not rated (deviation #364): on their turn, the last reply of the computer with
 * their move before it; while the computer thinks, their move alone. They may resign at any time.
 * An undo, a new game and a resignation give up the search under way, whose late reply is
 * dropped, and leaving the screen stops the engine.
 *
 * `localStorage` keeps the game at each change of it, its level and its side included, so that a
 * later visit goes on with it: found on the turn of the computer, it has the computer think again.
 *
 * @param {ComputerGameParams} params
 * @returns {import('../../types.js').GameSource} The source, for the game screen.
 */
export function useComputerGame({
  level,
  playerColor,
  initialSession,
  startEngine = createEngine,
}) {
  const [{ id, game, view }, setSession] = useState(() => initialSession ?? createSession());
  const [wasOverAtOpening] = useState(view.isOver);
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

  useEffect(() => {
    const isResigned = view.outcome.outcome === GAME_OUTCOMES.resignation;
    saveComputerGame({ id, level, playerColor, moves: getUciMoves(view.moves), isResigned });
  }, [id, level, playerColor, view]);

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
        setSession({ id, game, view: readGameView({ game, moves: [...view.moves, played] }) });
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
  }, [id, game, view, isComputerTurn, hasFailed, level]);

  const play = useCallback(
    /** @param {import('../../types.js').MoveRequest} move */
    ({ from, to, promotion }) => {
      if (!isPlayerTurn) return false;
      const played = playMove({ game, from, to, promotion, ply: view.moves.length + 1 });
      if (!played) return false;
      setSession({ id, game, view: readGameView({ game, moves: [...view.moves, played] }) });
      return true;
    },
    [id, game, view, isPlayerTurn]
  );

  const undoneMoveCount = countMovesToUndo({ view, playerColor });
  const canUndo = undoneMoveCount > 0;

  // The search under way, if any, stops with the turn of the computer, and its late reply is
  // dropped. The time of the last reply goes with it: the reply it measured may be taken back.
  const undo = useCallback(() => {
    if (!canUndo) return false;
    const keptMoves = view.moves.slice(0, view.moves.length - undoneMoveCount);
    setSession(replaySession({ id, moves: getUciMoves(keptMoves) }));
    setReplyTimeMs(null);
    return true;
  }, [canUndo, undoneMoveCount, id, view]);

  // The player may give up while the computer thinks: the search under way stops with the game
  // (deviation #370).
  const resign = useCallback(() => {
    if (view.isOver) return false;
    setSession({ id, game, view: readResignationView({ view, color: playerColor }) });
    return true;
  }, [id, game, view, playerColor]);

  const startNewGame = useCallback(() => {
    setSession(createSession());
    setReplyTimeMs(null);
  }, []);

  return useMemo(() => {
    const ending = getComputerEnding({ view, playerColor, level });
    return {
      id,
      view,
      title: COMPUTER_TEXTS.title,
      timeControl: formatLevel(level),
      settingsPath: ROUTE_PATHS.computerSettings,
      perspective: playerColor,
      // As the local game, it plays without a network, the engine included, but the « Partie
      // contre l'ordinateur » artboard does not say so, where « Partie locale » does (#363).
      isOfflineCapable: false,
      players: getComputerPlayers({ playerColor, level }),
      playableColor: isPlayerTurn ? playerColor : null,
      status: getComputerStatus({ view, ending, playerColor, replyTimeMs, hasFailed }),
      ending,
      wasOverAtOpening,
      canFlipEachTurn: false,
      canUndo,
      canResign: !view.isOver,
      resignationText: COMPUTER_TEXTS.resignationNotice,
      play,
      undo,
      resign,
      startNewGame,
    };
  }, [
    id,
    view,
    level,
    playerColor,
    isPlayerTurn,
    replyTimeMs,
    hasFailed,
    wasOverAtOpening,
    canUndo,
    play,
    undo,
    resign,
    startNewGame,
  ]);
}
