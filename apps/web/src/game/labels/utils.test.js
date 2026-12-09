import { describe, expect, it } from 'vitest';
import { GAME_OUTCOMES } from '../constants.js';
import { BEFORE_CASTLING, BEFORE_EN_PASSANT, BEFORE_PROMOTION, playGame } from '../test-utils.js';
import { readReviewView } from '../view/utils.js';
import { NBSP, SIDE_LABELS } from './constants.js';
import {
  fillText,
  getAnnouncement,
  getLabel,
  getPieceLabel,
  getReviewAnnouncement,
  getSquareLabel,
} from './utils.js';

describe('getLabel', () => {
  it('reads a label by its key', () => {
    expect(getLabel({ labels: SIDE_LABELS, key: 'black' })).toBe('noirs');
  });

  it.each([
    ['an unknown key', 'green'],
    ['a key of the prototype', 'toString'],
    ['a value that is not a string', 42],
    ['undefined', undefined],
  ])('returns null for %s', (_case, key) => {
    expect(getLabel({ labels: SIDE_LABELS, key })).toBeNull();
  });
});

describe('fillText', () => {
  it('replaces every placeholder', () => {
    expect(fillText({ text: '{a} et {b}, {a}', values: { a: 'x', b: 'y' } })).toBe('x et y, x');
  });

  it('leaves a text without placeholder as it is', () => {
    expect(fillText({ text: 'Pat.', values: {} })).toBe('Pat.');
  });
});

describe('getPieceLabel', () => {
  it.each([
    [{ type: 'queen', color: 'black' }, 'dame noire'],
    [{ type: 'knight', color: 'white' }, 'cavalier blanc'],
  ])('names %o', (piece, label) => {
    expect(getPieceLabel(piece)).toBe(label);
  });

  it.each([
    ['a missing piece', null],
    ['an unknown type', { type: 'dragon', color: 'white' }],
    ['an unknown color', { type: 'king', color: 'green' }],
    ['a type of the prototype', { type: 'constructor', color: 'white' }],
  ])('returns null for %s', (_case, piece) => {
    expect(getPieceLabel(piece)).toBeNull();
  });
});

describe('getSquareLabel', () => {
  it('names an empty square', () => {
    expect(getSquareLabel({ square: 'e4' })).toBe('e4, vide');
  });

  it('names the piece of a square and its states, in order', () => {
    const piece = { type: 'king', color: 'white' };

    expect(getSquareLabel({ square: 'e1', piece, isSelected: true, isCheck: true })).toBe(
      'e1, roi blanc, sélectionnée, en échec'
    );
    expect(getSquareLabel({ square: 'd5', piece, isTarget: true })).toBe(
      'd5, roi blanc, coup possible'
    );
  });
});

describe('getAnnouncement', () => {
  it('says whose turn it is before the first move', () => {
    const { view } = playGame([]);

    expect(getAnnouncement(view)).toBe('Aux blancs de jouer.');
  });

  it('says the last move, then whose turn it is', () => {
    expect(getAnnouncement(playGame(['e2e4']).view)).toBe(
      `Dernier coup${NBSP}: pion blanc de e2 à e4. Aux noirs de jouer.`
    );
  });

  it('says a capture, a special move and a promotion', () => {
    expect(getAnnouncement(playGame([...BEFORE_EN_PASSANT, 'e5d6']).view)).toBe(
      `Dernier coup${NBSP}: pion blanc de e5 à d6, prend pion noir, en-passant. Aux noirs de jouer.`
    );
    expect(getAnnouncement(playGame([...BEFORE_CASTLING, 'e1g1']).view)).toBe(
      `Dernier coup${NBSP}: roi blanc de e1 à g1, petit-roque. Aux noirs de jouer.`
    );
    expect(getAnnouncement(playGame([...BEFORE_PROMOTION, 'b7a8q']).view)).toBe(
      `Dernier coup${NBSP}: pion blanc de b7 à a8, prend tour noire, promu en dame. Aux noirs de jouer.`
    );
  });

  it('says a check before the turn', () => {
    expect(getAnnouncement(playGame(['e2e4', 'f7f6', 'd1h5']).view)).toBe(
      `Dernier coup${NBSP}: dame blanche de d1 à h5. Les noirs sont en échec. Aux noirs de jouer.`
    );
  });

  it.each([
    [
      { outcome: GAME_OUTCOMES.checkmate, color: 'white', winner: 'black' },
      'Échec et mat, les noirs gagnent.',
    ],
    [{ outcome: GAME_OUTCOMES.stalemate, color: 'black' }, 'Pat, match nul.'],
    [
      { outcome: GAME_OUTCOMES.draw, color: 'white', drawReason: 'fifty-move-rule' },
      `Match nul${NBSP}: cinquante coups sans prise ni mouvement de pion.`,
    ],
    [
      {
        outcome: GAME_OUTCOMES.draw,
        color: 'black',
        isCheck: true,
        drawReason: 'insufficient-material',
      },
      `Les noirs sont en échec. Match nul${NBSP}: matériel insuffisant pour mater.`,
    ],
    [
      { outcome: GAME_OUTCOMES.resignation, color: 'white', winner: 'black' },
      'Les blancs abandonnent, les noirs gagnent.',
    ],
    [
      { outcome: GAME_OUTCOMES.resignation, color: 'black', winner: 'black', isCheck: true },
      'Les blancs abandonnent, les noirs gagnent.',
    ],
    [
      { outcome: GAME_OUTCOMES.resignation, color: 'black', winner: 'white' },
      'Les noirs abandonnent, les blancs gagnent.',
    ],
  ])('says the end of the game: %o', (outcome, announcement) => {
    expect(getAnnouncement({ lastMove: null, outcome })).toBe(announcement);
  });
});

describe('getReviewAnnouncement', () => {
  /**
   * Reads the position after a move of a game.
   *
   * @param {readonly string[]} ucis The moves of the game.
   * @param {number} ply How many of them the position has seen.
   */
  const review = (ucis, ply) => readReviewView({ moves: playGame(ucis).moves, ply });

  it('says the number and the side of the move shown, then the move', () => {
    expect(getReviewAnnouncement(review(['e2e4', 'e7e5', 'g1f3'], 1))).toBe(
      `Position après le coup 1 des blancs${NBSP}: pion blanc de e2 à e4.`
    );
    expect(getReviewAnnouncement(review(['e2e4', 'e7e5', 'g1f3'], 2))).toBe(
      `Position après le coup 1 des noirs${NBSP}: pion noir de e7 à e5.`
    );
    expect(getReviewAnnouncement(review(['e2e4', 'e7e5', 'g1f3'], 3))).toBe(
      `Position après le coup 2 des blancs${NBSP}: cavalier blanc de g1 à f3.`
    );
  });

  it('says a capture, a special move and a promotion', () => {
    expect(getReviewAnnouncement(review([...BEFORE_PROMOTION, 'b7a8q'], 9))).toBe(
      `Position après le coup 5 des blancs${NBSP}: pion blanc de b7 à a8, prend tour noire, ` +
        'promu en dame.'
    );
  });

  it('says the king that the move checks', () => {
    expect(getReviewAnnouncement(review(['e2e4', 'f7f6', 'd1h5'], 3))).toBe(
      `Position après le coup 2 des blancs${NBSP}: dame blanche de d1 à h5. Les noirs sont en échec.`
    );
  });

  it('says nothing without a move, and leaves out an outcome it lacks', () => {
    expect(getReviewAnnouncement(review(['e2e4'], 0))).toBe('');
    const { lastMove } = review(['e2e4'], 1);
    expect(getReviewAnnouncement({ lastMove })).toBe(
      `Position après le coup 1 des blancs${NBSP}: pion blanc de e2 à e4.`
    );
  });
});
