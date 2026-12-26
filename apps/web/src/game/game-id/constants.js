/** How many random bytes a UUID holds. */
export const UUID_BYTE_COUNT = 16;

/** A game id: a UUID in lowercase, the only form that the API takes. */
export const GAME_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
