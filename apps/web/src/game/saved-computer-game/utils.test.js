import { describe, expect, it } from 'vitest';
import { parseSavedComputerGame, serializeSavedComputerGame } from './utils.js';

/** A readable game, whose fields the tests replace one at a time. */
const GAME_ID = '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16';
const KEPT = Object.freeze({ version: 1, level: 4, playerColor: 'white', moves: ['e2e4'] });

describe('serializeSavedComputerGame', () => {
  it('writes the version, the level, the side of the player and the moves', () => {
    expect(serializeSavedComputerGame({ level: 4, playerColor: 'white', moves: ['e2e4'] })).toBe(
      '{"version":1,"level":4,"playerColor":"white","moves":["e2e4"]}'
    );
  });

  it('adds the resignation of the player', () => {
    expect(
      serializeSavedComputerGame({ level: 8, playerColor: 'black', moves: [], isResigned: true })
    ).toBe('{"version":1,"level":8,"playerColor":"black","moves":[],"isResigned":true}');
  });
});

describe('parseSavedComputerGame', () => {
  it.each([
    { level: 1, playerColor: 'white', moves: [], isResigned: false },
    { level: 8, playerColor: 'black', moves: ['e2e4', 'e7e5'], isResigned: true },
  ])('reads back what was written: %o', (game) => {
    expect(parseSavedComputerGame(serializeSavedComputerGame(game))).toEqual(game);
  });

  it('reads back the id of the game', () => {
    const text = serializeSavedComputerGame({ ...KEPT, id: GAME_ID });

    expect(JSON.parse(text)).toEqual({ ...KEPT, id: GAME_ID });
    expect(parseSavedComputerGame(text).id).toBe(GAME_ID);
  });

  it('neither writes nor reads an id that is not one', () => {
    expect(JSON.parse(serializeSavedComputerGame({ ...KEPT, id: 'a1' }))).toEqual(KEPT);
    expect(parseSavedComputerGame(JSON.stringify({ ...KEPT, id: 'a1' })).id).toBeUndefined();
  });

  it('leaves aside a field it does not know', () => {
    expect(parseSavedComputerGame(JSON.stringify({ ...KEPT, clock: 'a1' }))).toEqual({
      level: 4,
      playerColor: 'white',
      moves: ['e2e4'],
      isResigned: false,
    });
  });

  it('reads a resignation that is not true as a game going on', () => {
    const text = JSON.stringify({ ...KEPT, isResigned: 'true' });

    expect(parseSavedComputerGame(text).isResigned).toBe(false);
  });

  it.each([
    ['no version', { version: undefined }],
    ['another version', { version: 2 }],
    ['a level below 1', { level: 0 }],
    ['a level above 8', { level: 9 }],
    ['a level between two', { level: 2.5 }],
    ['a level in a string', { level: '4' }],
    ['no level', { level: undefined }],
    ['a side that is not one', { playerColor: 'green' }],
    ['no side', { playerColor: undefined }],
    ['moves that are not a list', { moves: 'e2e4' }],
    ['a move that is not a string', { moves: ['e2e4', 5] }],
    ['no moves', { moves: undefined }],
  ])('refuses a game with %s', (_case, change) => {
    expect(parseSavedComputerGame(JSON.stringify({ ...KEPT, ...change }))).toBeNull();
  });

  it.each([null, undefined, 42, '', 'not json', 'null', '[]', '"e2e4"', '{"version":1'])(
    'refuses %o',
    (text) => {
      expect(parseSavedComputerGame(text)).toBeNull();
    }
  );
});
