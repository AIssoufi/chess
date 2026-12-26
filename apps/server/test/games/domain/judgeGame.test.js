import { describe, expect, it } from 'vitest';
import { judgeGame } from '../../../src/games/domain/judgeGame.js';
import {
  BLACK_MATES,
  FIFTY_MOVES,
  INSUFFICIENT_MATERIAL,
  REPETITION,
  STALEMATE,
  UNFINISHED,
  WHITE_MATES,
  makeFinishedGame,
} from '../../helpers/games.js';

/** The fields of a game against the computer, which the player plays with white. */
const COMPUTER_GAME = Object.freeze({ mode: 'computer', level: 4, playerColor: 'white' });

describe('judgeGame', () => {
  it.each([
    ['a mate of black', BLACK_MATES, 'black', 'checkmate'],
    ['a mate of white', WHITE_MATES, 'white', 'checkmate'],
    ['a stalemate', STALEMATE, 'draw', 'stalemate'],
    ['a position seen three times', REPETITION, 'draw', 'threefold-repetition'],
    ['fifty moves without progress', FIFTY_MOVES, 'draw', 'fifty-move-rule'],
    ['too few pieces', INSUFFICIENT_MATERIAL, 'draw', 'insufficient-material'],
  ])('finds %s in both modes', (_case, moves, result, endReason) => {
    expect(judgeGame(makeFinishedGame({ moves }))).toEqual({ result, endReason });
    expect(judgeGame(makeFinishedGame({ ...COMPUTER_GAME, moves }))).toEqual({ result, endReason });
  });

  it.each([
    ['white', UNFINISHED.slice(0, 2), 'black'],
    ['black', UNFINISHED, 'white'],
  ])('gives up for %s, the side to move, on one screen', (_loser, moves, result) => {
    const verdict = judgeGame(makeFinishedGame({ moves, ending: 'resignation' }));
    expect(verdict).toEqual({ result, endReason: 'resignation' });
  });

  it.each([
    ['white', 'black'],
    ['black', 'white'],
  ])('gives up for the player of %s, whoever is to move', (playerColor, result) => {
    for (const moves of [UNFINISHED, UNFINISHED.slice(0, 2)]) {
      const game = { ...COMPUTER_GAME, playerColor, moves, ending: 'resignation' };
      expect(judgeGame(makeFinishedGame(game))).toEqual({ result, endReason: 'resignation' });
    }
  });

  it('accepts a draw that two players agree on, never one with the computer', () => {
    const agreement = { moves: UNFINISHED, ending: 'agreement' };
    expect(judgeGame(makeFinishedGame(agreement))).toEqual({
      result: 'draw',
      endReason: 'agreement',
    });
    expect(judgeGame(makeFinishedGame({ ...COMPUTER_GAME, ...agreement }))).toBeNull();
  });

  it.each([
    ['a game still going on', UNFINISHED, null],
    ['a game still going on, with an unknown end', UNFINISHED, 'time'],
    ['no move', [], 'resignation'],
    ['an illegal move', ['e2e5'], 'resignation'],
    ['a text that is not a move', ['e2e4', 'hello'], 'resignation'],
    ['a move after the mate', [...BLACK_MATES, 'e2e4'], null],
    ['a resignation after the mate', BLACK_MATES, 'resignation'],
    ['an agreement after the mate', BLACK_MATES, 'agreement'],
  ])('refuses %s', (_case, moves, ending) => {
    expect(judgeGame(makeFinishedGame({ moves, ending }))).toBeNull();
  });
});
