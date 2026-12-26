import { describe, expect, it } from 'vitest';
import { NBSP } from '../../../game/labels/constants.js';
import { buildGame } from '../../../history/test-utils.js';
import {
  describeGame,
  formatGameCount,
  getOpponentName,
  getResult,
  getRowDetail,
  isSideResult,
} from './games.js';

/** A game on one screen, as the API gives it. */
const LOCAL_GAME = Object.freeze({ mode: 'local', level: null, playerColor: null });

describe('getResult', () => {
  it.each([
    ['white', 'white', 'win'],
    ['black', 'white', 'loss'],
    ['black', 'black', 'win'],
    ['white', 'black', 'loss'],
    ['draw', 'white', 'draw'],
    ['draw', 'black', 'draw'],
  ])('reads %s, played with %s against the computer, as a %s', (result, playerColor, expected) => {
    expect(getResult(buildGame({ result, playerColor }))).toBe(expected);
  });

  it.each([
    ['white', 'whiteWins'],
    ['black', 'blackWins'],
    ['draw', 'draw'],
  ])('reads %s on one screen as %s', (result, expected) => {
    expect(getResult(buildGame({ ...LOCAL_GAME, result }))).toBe(expected);
  });
});

describe('isSideResult', () => {
  it.each([
    ['whiteWins', true],
    ['blackWins', true],
    ['win', false],
    ['loss', false],
    ['draw', false],
    [undefined, false],
  ])('answers %s with %s', (result, expected) => {
    expect(isSideResult(result)).toBe(expected);
  });
});

describe('getOpponentName', () => {
  it.each([[1], [8]])('names the computer with its level %i', (level) => {
    expect(getOpponentName(buildGame({ level }))).toBe(`Ordinateur niv.${NBSP}${level}`);
  });

  it('names the other player of the device', () => {
    expect(getOpponentName(buildGame(LOCAL_GAME))).toBe('Joueur local');
  });

  it.each([[null], [undefined], ['4'], [4.5]])('leaves out a level that is %o', (level) => {
    expect(getOpponentName(buildGame({ level }))).toBe('Ordinateur');
  });

  it('gives nothing for a mode that the page does not know', () => {
    expect(getOpponentName({ mode: 'online', level: null })).toBe('');
  });
});

describe('describeGame', () => {
  const now = Date.parse('2026-12-20T15:00:00.000Z');

  it('words a game against the computer', () => {
    expect(describeGame({ game: buildGame(), now })).toEqual({
      id: 'game-1',
      result: 'win',
      resultLabel: 'Victoire',
      opponent: `Ordinateur niv.${NBSP}4`,
      mode: 'Ordinateur',
      ending: 'Mat',
      endedAt: '2026-12-20T12:00:00.000Z',
      day: 'Aujourd’hui',
    });
  });

  it.each([
    ['white', 'Blancs gagnent'],
    ['black', 'Noirs gagnent'],
    ['draw', 'Nulle'],
  ])('words the result %s on one screen', (result, resultLabel) => {
    const game = buildGame({ ...LOCAL_GAME, result });

    expect(describeGame({ game, now })).toMatchObject({
      resultLabel,
      opponent: 'Joueur local',
      mode: 'Local',
    });
  });

  it.each([
    ['white', 'Victoire'],
    ['black', 'Défaite'],
    ['draw', 'Nulle'],
  ])('words the result %s against the computer', (result, resultLabel) => {
    expect(describeGame({ game: buildGame({ result }), now })).toMatchObject({ resultLabel });
  });

  it.each([
    ['checkmate', 'Mat'],
    ['resignation', 'Abandon'],
    ['stalemate', 'Pat'],
    ['threefold-repetition', 'Répétition'],
    ['agreement', 'Accord'],
    ['fifty-move-rule', `50${NBSP}coups`],
    ['insufficient-material', 'Matériel insuffisant'],
    ['timeout', ''],
    ['toString', ''],
    [undefined, ''],
  ])('words the ending %s', (endReason, ending) => {
    expect(describeGame({ game: buildGame({ endReason }), now }).ending).toBe(ending);
  });

  it('leaves out a mode that the page does not know', () => {
    expect(describeGame({ game: buildGame({ mode: 'online' }), now }).mode).toBe('');
  });
});

describe('getRowDetail', () => {
  it.each([
    [
      { mode: 'Ordinateur', result: 'win', resultLabel: 'Victoire', ending: 'Mat' },
      'Ordinateur · Mat',
    ],
    [
      { mode: 'Local', result: 'blackWins', resultLabel: 'Noirs gagnent', ending: 'Abandon' },
      'Local · Noirs gagnent · Abandon',
    ],
    [{ mode: 'Local', result: 'draw', resultLabel: 'Nulle', ending: 'Pat' }, 'Local · Pat'],
    [{ mode: 'Ordinateur', result: 'loss', resultLabel: 'Défaite', ending: '' }, 'Ordinateur'],
    [{ mode: '', result: 'loss', resultLabel: 'Défaite', ending: '' }, ''],
  ])('words the second line of %o', (row, detail) => {
    expect(getRowDetail(row)).toBe(detail);
  });
});

describe('formatGameCount', () => {
  it.each([
    [0, `0${NBSP}parties`],
    [1, `1${NBSP}partie`],
    [2, `2${NBSP}parties`],
    [1200, `1200${NBSP}parties`],
  ])('counts %i games', (total, text) => {
    expect(formatGameCount(total)).toBe(text);
  });
});
