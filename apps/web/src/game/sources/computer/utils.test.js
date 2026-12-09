import { describe, expect, it } from 'vitest';
import { NBSP } from '../../labels/constants.js';
import { BEFORE_PROMOTION, FOOLS_MATE, REPETITION, STALEMATE, playGame } from '../../test-utils.js';
import { readResignationView } from '../../view/utils.js';
import {
  countMovesToUndo,
  formatReplyTime,
  getComputerEnding,
  getComputerPlayers,
  getComputerStatus,
} from './utils.js';

describe('formatReplyTime', () => {
  it.each([
    [640, '0,6'],
    [300, '0,3'],
    [3000, '3,0'],
    [12_345, '12,3'],
    [0, '0,0'],
    [49, '0,0'],
    [50, '0,1'],
  ])('writes %i ms as %s s', (replyTimeMs, seconds) => {
    expect(formatReplyTime(replyTimeMs)).toBe(seconds);
  });
});

describe('getComputerPlayers', () => {
  it('names the player and the computer with its level', () => {
    expect(getComputerPlayers({ playerColor: 'white', level: 4 })).toEqual({
      white: { name: 'Vous' },
      black: { name: 'Ordinateur', detail: 'niveau 4' },
    });
  });

  it('puts the computer on white when the player takes black', () => {
    expect(getComputerPlayers({ playerColor: 'black', level: 8 })).toEqual({
      black: { name: 'Vous' },
      white: { name: 'Ordinateur', detail: 'niveau 8' },
    });
  });
});

describe('getComputerEnding', () => {
  const foolsMate = playGame(FOOLS_MATE).view;

  it('returns nothing while the game goes on', () => {
    expect(
      getComputerEnding({ view: playGame(['e2e4']).view, playerColor: 'white', level: 4 })
    ).toBeNull();
  });

  it('celebrates the player who mates the computer, with the level and the moves', () => {
    expect(getComputerEnding({ view: foolsMate, playerColor: 'black', level: 4 })).toEqual({
      title: `Victoire${NBSP}!`,
      subtitle: 'Vous battez le niveau 4 en 2 coups.',
      isWin: true,
    });
  });

  it('tells the player that the computer mated them', () => {
    expect(getComputerEnding({ view: foolsMate, playerColor: 'white', level: 1 })).toEqual({
      title: 'Défaite',
      subtitle: 'L’ordinateur gagne en 2 coups.',
      isWin: false,
    });
  });

  it.each([
    ['white, on its turn', 'white', ['e2e4', 'e7e5'], '2e'],
    ['white, while the computer thinks', 'white', ['e2e4', 'e7e5', 'g1f3'], '2e'],
    ['black, before its first move', 'black', ['e2e4'], '1er'],
  ])('tells the player with %s that they resigned, with no win', (_case, color, moves, move) => {
    const view = readResignationView({ view: playGame(moves).view, color });

    expect(getComputerEnding({ view, playerColor: color, level: 4 })).toEqual({
      title: 'Défaite',
      subtitle: `Vous abandonnez au ${move} coup.`,
      isWin: false,
    });
  });

  it('explains a stalemate and a draw as in every mode', () => {
    expect(
      getComputerEnding({ view: playGame(STALEMATE).view, playerColor: 'white', level: 4 })
    ).toEqual({
      title: 'Pat',
      subtitle: 'Les noirs n’ont plus de coup légal et ne sont pas en échec.',
      isWin: false,
    });
    expect(
      getComputerEnding({ view: playGame(REPETITION).view, playerColor: 'black', level: 4 })
    ).toEqual({ title: 'Nulle', subtitle: 'Position répétée trois fois.', isWin: false });
  });
});

describe('getComputerStatus', () => {
  const start = playGame([]).view;
  const base = { ending: null, playerColor: 'white', replyTimeMs: null, hasFailed: false };

  it('says that the player is to play', () => {
    expect(getComputerStatus({ ...base, view: start })).toEqual({
      title: 'À vous de jouer',
      detail: null,
      isPending: false,
    });
  });

  it('says how long the computer took over its last move', () => {
    const { view } = playGame(['e2e4', 'e7e5']);

    expect(getComputerStatus({ ...base, view, replyTimeMs: 640 })).toEqual({
      title: 'À vous de jouer',
      detail: `l’ordinateur a répondu en 0,6${NBSP}s`,
      isPending: false,
    });
  });

  it('says that the king of the player is in check, rather than the time', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);

    expect(getComputerStatus({ ...base, view, playerColor: 'black', replyTimeMs: 300 })).toEqual({
      title: 'À vous de jouer',
      detail: 'votre roi est en échec',
      isPending: false,
    });
  });

  it('says that the computer thinks on its turn, with a spinner', () => {
    expect(getComputerStatus({ ...base, view: start, playerColor: 'black' })).toEqual({
      title: 'L’ordinateur réfléchit…',
      detail: null,
      isPending: true,
    });
  });

  it('says that the computer cannot play when its engine failed', () => {
    expect(
      getComputerStatus({ ...base, view: start, playerColor: 'black', hasFailed: true })
    ).toEqual({
      title: 'L’ordinateur ne répond pas',
      detail: 'rechargez la page pour réessayer',
      isPending: false,
    });
  });

  it('gives the result once the game is over', () => {
    const view = playGame(FOOLS_MATE).view;
    const ending = getComputerEnding({ view, playerColor: 'white', level: 4 });

    expect(getComputerStatus({ ...base, view, ending, hasFailed: true })).toEqual({
      title: 'Défaite',
      detail: null,
      isPending: false,
    });
  });
});

describe('countMovesToUndo', () => {
  it.each([
    ['white', []],
    ['black', []],
    ['black', ['e2e4']],
  ])('takes back nothing before the first move of the player with %s, after %j', (color, ucis) => {
    expect(countMovesToUndo({ view: playGame(ucis).view, playerColor: color })).toBe(0);
  });

  it.each([
    ['white', ['e2e4', 'e7e5']],
    ['black', ['e2e4', 'e7e5', 'g1f3']],
    ['white', [...BEFORE_PROMOTION, 'b7a8q', 'c6d4']],
  ])(
    'takes back the reply of the computer with the move of the player with %s, on their turn',
    (color, ucis) => {
      expect(countMovesToUndo({ view: playGame(ucis).view, playerColor: color })).toBe(2);
    }
  );

  it.each([
    ['white', ['e2e4']],
    ['black', ['e2e4', 'e7e5']],
    ['white', [...BEFORE_PROMOTION, 'b7a8q']],
  ])('takes back the move of the player with %s alone while the computer thinks', (color, ucis) => {
    expect(countMovesToUndo({ view: playGame(ucis).view, playerColor: color })).toBe(1);
  });

  it.each([
    ['the player who mated', 'black'],
    ['the player who was mated', 'white'],
  ])('takes back nothing once the game is over, for %s', (_case, color) => {
    expect(countMovesToUndo({ view: playGame(FOOLS_MATE).view, playerColor: color })).toBe(0);
  });

  it('takes back nothing once the player resigned', () => {
    const view = readResignationView({ view: playGame(['e2e4', 'e7e5']).view, color: 'white' });

    expect(countMovesToUndo({ view, playerColor: 'white' })).toBe(0);
  });
});
