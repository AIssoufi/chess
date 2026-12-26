import { describe, expect, it } from 'vitest';
import { isStringList, parseJson, parseSavedGame, serializeSavedGame } from './utils.js';

const GAME_ID = '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16';

describe('isStringList', () => {
  it.each([
    [[], true],
    [['e2e4', ''], true],
    [['e2e4', null], false],
    ['e2e4', false],
    [null, false],
    [undefined, false],
  ])('tells whether %o is a list of strings: %s', (value, expected) => {
    expect(isStringList(value)).toBe(expected);
  });
});

describe('parseJson', () => {
  it('reads a JSON text, and nothing from any other', () => {
    expect(parseJson('{"version":1}')).toEqual({ version: 1 });
    expect(parseJson('null')).toBeNull();
    expect(parseJson('{"version":')).toBeUndefined();
    expect(parseJson('')).toBeUndefined();
  });
});

describe('serializeSavedGame', () => {
  it('writes the version and the moves, as the former page did', () => {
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

  it('adds the resignation of the side to play, before any move too', () => {
    expect(serializeSavedGame({ moves: ['e2e4'], isResigned: true })).toBe(
      '{"version":1,"moves":["e2e4"],"isResigned":true}'
    );
    expect(serializeSavedGame({ moves: [], isResigned: true })).toBe(
      '{"version":1,"moves":[],"isResigned":true}'
    );
    expect(serializeSavedGame({ moves: ['e2e4'], isResigned: false })).toBe(
      '{"version":1,"moves":["e2e4"]}'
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
  ])('leaves out a draw or a resignation flag that is %s', (_case, flag) => {
    expect(serializeSavedGame({ moves: [], isDrawAgreed: flag })).toBe('{"version":1,"moves":[]}');
    expect(serializeSavedGame({ moves: [], isResigned: flag })).toBe('{"version":1,"moves":[]}');
  });
});

describe('parseSavedGame', () => {
  it('reads back the id of the game', () => {
    const text = serializeSavedGame({ id: GAME_ID, moves: ['e2e4'] });

    expect(text).toBe(`{"version":1,"moves":["e2e4"],"id":"${GAME_ID}"}`);
    expect(parseSavedGame(text)).toMatchObject({ id: GAME_ID, moves: ['e2e4'] });
  });

  it.each([undefined, null, 42, '', 'a1', GAME_ID.toUpperCase()])(
    'neither writes nor reads the id %s, which is not one',
    (id) => {
      const kept = JSON.stringify({ version: 1, moves: ['e2e4'], id });

      expect(serializeSavedGame({ id, moves: ['e2e4'] })).toBe('{"version":1,"moves":["e2e4"]}');
      expect(parseSavedGame(kept).id).toBeUndefined();
    }
  );

  it('reads the game that serializeSavedGame wrote', () => {
    expect(parseSavedGame(serializeSavedGame({ moves: ['e2e4'] }))).toEqual({
      moves: ['e2e4'],
      isDrawAgreed: false,
      isResigned: false,
    });
    expect(parseSavedGame(serializeSavedGame({ moves: [] }))).toEqual({
      moves: [],
      isDrawAgreed: false,
      isResigned: false,
    });
    expect(parseSavedGame(serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true }))).toEqual({
      moves: ['e2e4'],
      isDrawAgreed: true,
      isResigned: false,
    });
    expect(parseSavedGame(serializeSavedGame({ moves: ['e2e4'], isResigned: true }))).toEqual({
      moves: ['e2e4'],
      isDrawAgreed: false,
      isResigned: true,
    });
  });

  it.each([
    ['a string', '"true"'],
    ['a number', '1'],
    ['null', 'null'],
    ['false', 'false'],
  ])('reads a draw or a resignation flag that is %s as a game going on', (_case, flag) => {
    const drawn = `{"version":1,"moves":["e2e4"],"isDrawAgreed":${flag}}`;
    const resigned = `{"version":1,"moves":["e2e4"],"isResigned":${flag}}`;
    const goingOn = { moves: ['e2e4'], isDrawAgreed: false, isResigned: false };

    expect(parseSavedGame(drawn)).toEqual(goingOn);
    expect(parseSavedGame(resigned)).toEqual(goingOn);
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
    ['a resignation without moves', '{"version":1,"isResigned":true}'],
  ])('returns null for %s', (_case, text) => {
    expect(parseSavedGame(text)).toBeNull();
  });
});
