import { GAME_ID_PATTERN, UUID_BYTE_COUNT } from './constants.js';

/**
 * Draws the id of a new game: a random UUID (version 4) in lowercase, that nobody can guess and
 * that does not depend on letter case. The account keeps one row for each id, however often the
 * game is sent. It does not use `crypto.randomUUID`, which a page served without HTTPS, such as a
 * phone on the address of a development computer, does not have.
 *
 * @returns {string} The id.
 * @example
 * createGameId(); // '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16'
 */
export function createGameId() {
  const bytes = crypto.getRandomValues(new Uint8Array(UUID_BYTE_COUNT));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/**
 * Tells whether a value is the id of a game, as `createGameId` draws them.
 *
 * @param {unknown} value The value to check, such as one read from `localStorage`.
 * @returns {boolean} `true` for a UUID in lowercase.
 */
export function isGameId(value) {
  return typeof value === 'string' && GAME_ID_PATTERN.test(value);
}
