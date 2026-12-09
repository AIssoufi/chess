import { describe, expect, it } from 'vitest';
import { parseSavedGame, serializeSavedGame } from './utils.js';

describe('serializeSavedGame', () => {
  it('writes the version and the moves, as the current page does', () => {
    expect(serializeSavedGame({ moves: ['e2e4', 'e7e5'] })).toBe(
      '{"version":1,"moves":["e2e4","e7e5"]}'
    );
    expect(serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: false })).toBe(
      '{"version":1,"moves":["e2e4"]}'
    );
  });

  it('adds the draw that the players agreed to', () => {
    expect(serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true })).toBe(
      '{"version":1,"moves":["e2e4"],"isDrawAgreed":true}'
    );
  });

  it.each([
    ['a value that is not a list', { moves: 'e2e4' }],
    ['a list with a value that is not a string', { moves: ['e2e4', 7] }],
    ['no moves', {}],
    ['no parameters', undefined],
  ])('writes a game without moves for %s', (_case, params) => {
    expect(serializeSavedGame(params)).toBe('{"version":1,"moves":[]}');
  });

  it.each([
    ['a string', 'true'],
    ['a number', 1],
    ['null', null],
  ])('leaves out a draw flag that is %s', (_case, isDrawAgreed) => {
    expect(serializeSavedGame({ moves: [], isDrawAgreed })).toBe('{"version":1,"moves":[]}');
  });
});

describe('parseSavedGame', () => {
  it('reads the game that serializeSavedGame wrote', () => {
    expect(parseSavedGame(serializeSavedGame({ moves: ['e2e4'] }))).toEqual({
      moves: ['e2e4'],
      isDrawAgreed: false,
    });
    expect(parseSavedGame(serializeSavedGame({ moves: [] }))).toEqual({
      moves: [],
      isDrawAgreed: false,
    });
    expect(parseSavedGame(serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true }))).toEqual({
      moves: ['e2e4'],
      isDrawAgreed: true,
    });
  });

  it.each([
    ['a string', '"true"'],
    ['a number', '1'],
    ['null', 'null'],
    ['false', 'false'],
  ])('reads a draw flag that is %s as a game going on', (_case, flag) => {
    const text = `{"version":1,"moves":["e2e4"],"isDrawAgreed":${flag}}`;

    expect(parseSavedGame(text)).toEqual({ moves: ['e2e4'], isDrawAgreed: false });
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
    ['a draw without moves', '{"version":1,"isDrawAgreed":true}'],
  ])('returns null for %s', (_case, text) => {
    expect(parseSavedGame(text)).toBeNull();
  });
});
