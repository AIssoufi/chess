import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { ACCOUNT_STATUSES } from '../../../account/constants.js';
import { useAccount } from '../../../account/hooks/useAccount/useAccount.js';
import { ACCOUNT_WAIT_MS } from '../../constants.js';
import { keepFinishedGame } from '../../keeping.js';
import { toFinishedGame } from '../../utils.js';

/**
 * @typedef {object} WaitingGame
 * @property {import('../../api.js').FinishedGame} game The game that ended.
 * @property {number} endedAtMs When it ended, in milliseconds since 1970.
 */

/**
 * Gives each game that ends on this screen to the account of the player, once. It needs a
 * `QueryClientProvider` around it, as `App` gives.
 *
 * It only sends a game that it saw going on: one that was already over when the screen opened, as
 * after a reload of its last position, was sent at its end. A game given up before its first move
 * is no game, and one that a visitor finishes is never sent, even after a sign-in. While the app
 * does not know the account of a signed-in player yet, the game waits for it, at most
 * `ACCOUNT_WAIT_MS` and as long as the screen shows.
 *
 * @param {import('../../utils.js').FinishedGameParams} params The game that the screen plays.
 * @example
 * const source = useLocalGame();
 * useGameKeeping({ id: source.id, mode: GAME_MODES.local, view: source.view });
 */
export function useGameKeeping({ id, mode, view, level = null, playerColor = null }) {
  const queryClient = useQueryClient();
  const { status, account } = useAccount();
  const ongoingGameId = useRef(/** @type {string | null} */ (null));
  const waitingGames = useRef(/** @type {WaitingGame[]} */ ([]));

  // Before the effect that sends, which then finds the game that has just ended.
  useEffect(() => {
    if (!view.isOver) {
      ongoingGameId.current = id;
      return;
    }
    const isEndSeen = ongoingGameId.current === id;
    ongoingGameId.current = null;
    const isKept = isEndSeen && view.moves.length > 0;
    if (!isKept) return;
    const game = toFinishedGame({ id, mode, view, level, playerColor });
    waitingGames.current.push({ game, endedAtMs: Date.now() });
  }, [id, mode, view, level, playerColor]);

  useEffect(() => {
    if (status === ACCOUNT_STATUSES.pending) return;
    const games = waitingGames.current;
    waitingGames.current = [];
    if (account === null) return;
    for (const { game, endedAtMs } of games) {
      const isDateRight = Date.now() - endedAtMs <= ACCOUNT_WAIT_MS;
      if (isDateRight) keepFinishedGame({ queryClient, accountId: account.id, game });
    }
  }, [status, account, view, queryClient]);
}
