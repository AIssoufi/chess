/**
 * The path of the account of the signed-in player (docs/architecture/server.md, « REST endpoints »).
 */
export const ME_PATH = '/api/me';

/** The methods that `ME_PATH` answers: read the account, change its pseudo and settings. */
export const ME_METHODS = Object.freeze({ read: 'GET', change: 'PATCH' });

/** The codes of the errors of `ME_PATH` itself. */
export const ME_ERROR_CODES = Object.freeze({ otherAccount: 'OTHER_ACCOUNT' });

/** The `Allow` header of a 405 of `ME_PATH`, which lists its methods. */
export const ME_ALLOW_HEADER = Object.values(ME_METHODS).join(', ');
