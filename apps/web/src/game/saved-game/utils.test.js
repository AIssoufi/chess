import { describe, expect, it } from 'vitest';
import { parseSavedGame, serializeSavedGame } from './utils.js';

describe('serializeSavedGame', () => {
  it('writes the version and the moves, as the current page does', () => {
    expect(serializeSavedGame(['e2e4', 'e7e5'])).toBe('{"version":1,"moves":["e2e4","e7e5"]}');
  });

  it.each([
    ['a value that is not a list', 'e2e4'],
    ['a list with a value that is not a string', ['e2e4', 7]],
    ['undefined', undefined],
  ])('writes a game without moves for %s', (_case, moves) => {
    expect(serializeSavedGame(moves)).toBe('{"version":1,"moves":[]}');
  });
});

describe('parseSavedGame', () => {
  it('reads the moves that serializeSavedGame wrote', () => {
    expect(parseSavedGame(serializeSavedGame(['e2e4']))).toEqual(['e2e4']);
    expect(parseSavedGame(serializeSavedGame([]))).toEqual([]);
  });

  it.each([
    ['nothing kept', null],
    ['a value that is not a string', 42],
    ['a text that is not JSON', '{version'],
    ['JSON that is not an object', '"e2e4"'],
    ['JSON null', 'null'],
    ['another version', '{"version":2,"moves":["e2e4"]}'],
    ['moves that are not a list', '{"version":1,"moves":"e2e4"}'],
    ['moves that are not strings', '{"version":1,"moves":[1,2]}'],
    ['no moves', '{"version":1}'],
  ])('returns null for %s', (_case, text) => {
    expect(parseSavedGame(text)).toBeNull();
  });
});
