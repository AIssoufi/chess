import { ACCOUNT_QUERY_KEY } from '../account/constants.js';
import { AccountRequestError } from '../account/errors.js';
import { isOfAnotherSession } from '../account/utils.js';
import { sendFinishedGame } from './api.js';
import { GAMES_QUERY_KEY } from './constants.js';

/**
 * @typedef {object} KeepFinishedGameParams
 * @property {import('@tanstack/react-query').QueryClient} queryClient The client of the app.
 * @property {string} accountId The id of the account of the player.
 * @property {import('./api.js').FinishedGame} game The game.
 */

/**
 * Gives a finished game to the account, then has the history read again. A refusal or a missing
 * network shows nothing: the game ends as it does for a visitor, and is not in the history (#497
 * will send it later). A session that ended, or that is the one of another player, has the account
 * read again, as after a change of the settings.
 *
 * @param {KeepFinishedGameParams} params
 * @returns {Promise<void>} Resolves once the API answered, or did not.
 */
export async function keepFinishedGame({ queryClient, accountId, game }) {
  try {
    await sendFinishedGame({ accountId, game });
    queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY });
  } catch (error) {
    if (!(error instanceof AccountRequestError)) throw error;
    if (isOfAnotherSession(error)) queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }
}
