import { describe, expect, it } from 'vitest';
import { readFinishedGame } from '../../../src/games/http/utils.js';
import { GAME_ID, makeFinishedGame } from '../../helpers/games.js';

/** A game on one screen, given up after its first move. */
const LOCAL_GAME = makeFinishedGame({ moves: ['e2e4'], ending: 'resignation' });

/** The same game against the computer. */
const COMPUTER_GAME = Object.freeze({
  ...LOCAL_GAME,
  mode: 'computer',
  level: 4,
  playerColor: 'black',
});

/** The body of the game on one screen. */
const LOCAL_BODY = Object.freeze({ accountId: 'ada', ...LOCAL_GAME });

/** The body of the game against the computer. */
const COMPUTER_BODY = Object.freeze({ accountId: 'ada', ...COMPUTER_GAME });

describe('readFinishedGame', () => {
  it('reads a game on one screen, without level nor color of the player', () => {
    const expected = { accountId: 'ada', finishedGame: LOCAL_GAME };
    expect(readFinishedGame(LOCAL_BODY)).toEqual(expected);
    expect(readFinishedGame({ ...LOCAL_BODY, level: 4, playerColor: 'white' })).toEqual(expected);
  });

  it('reads a game against the computer', () => {
    expect(readFinishedGame(COMPUTER_BODY)).toEqual({
      accountId: 'ada',
      finishedGame: COMPUTER_GAME,
    });
  });

  it('leaves a result of the body aside', () => {
    const { finishedGame } = readFinishedGame({ ...LOCAL_BODY, result: 'white' });
    expect(finishedGame).not.toHaveProperty('result');
  });

  it.each([[null], [undefined]])('takes the ending %j for none', (ending) => {
    expect(readFinishedGame({ ...LOCAL_BODY, ending }).finishedGame.ending).toBeNull();
  });

  it.each([[1], [8]])('reads the level %j', (level) => {
    expect(readFinishedGame({ ...COMPUTER_BODY, level }).finishedGame.level).toBe(level);
  });

  it('reads 1,000 half-moves and no more', () => {
    const moves = Array(1000).fill('e2e4');
    expect(readFinishedGame({ ...LOCAL_BODY, moves }).finishedGame.moves).toEqual(moves);
    expect(readFinishedGame({ ...LOCAL_BODY, moves: [...moves, 'e7e5'] })).toBeNull();
  });

  it.each([
    ['no body', null],
    ['an empty body', {}],
    ['no account', { ...LOCAL_BODY, accountId: undefined }],
    ['an account that is not a text', { ...LOCAL_BODY, accountId: 42 }],
    ['no id', { ...LOCAL_BODY, id: undefined }],
    ['an id with capitals', { ...LOCAL_BODY, id: GAME_ID.toUpperCase() }],
    ['an id that is easy to guess', { ...LOCAL_BODY, id: '42' }],
    ['an id with more after it', { ...LOCAL_BODY, id: `${GAME_ID}/revoir` }],
    ['an id in a list', { ...LOCAL_BODY, id: [GAME_ID] }],
    ['no mode', { ...LOCAL_BODY, mode: undefined }],
    ['an unknown mode', { ...COMPUTER_BODY, mode: 'online' }],
    ['no moves', { ...LOCAL_BODY, moves: undefined }],
    ['an empty list of moves', { ...LOCAL_BODY, moves: [] }],
    ['moves in a text', { ...LOCAL_BODY, moves: 'e2e4' }],
    ['a move that is not a text', { ...LOCAL_BODY, moves: [42] }],
    ['a move that is too long', { ...LOCAL_BODY, moves: ['e7e8qq'] }],
    ['an unknown ending', { ...LOCAL_BODY, ending: 'time' }],
    ['no level', { ...COMPUTER_BODY, level: undefined }],
    ['the level 0', { ...COMPUTER_BODY, level: 0 }],
    ['the level 9', { ...COMPUTER_BODY, level: 9 }],
    ['the level 4.5', { ...COMPUTER_BODY, level: 4.5 }],
    ['a level in a text', { ...COMPUTER_BODY, level: '4' }],
    ['no color of the player', { ...COMPUTER_BODY, playerColor: undefined }],
    ['an unknown color', { ...COMPUTER_BODY, playerColor: 'random' }],
  ])('refuses %s', (_case, body) => {
    expect(readFinishedGame(body)).toBeNull();
  });
});
