import { describe, it, expect } from 'vitest';
import { isOpponentPiece, isPromotionMove } from '../src/moves/utils.js';

const WHITE_PAWN = Object.freeze({ type: 'pawn', color: 'white', hasMoved: false });
const BLACK_ROOK = Object.freeze({ type: 'rook', color: 'black', hasMoved: false });

describe('isOpponentPiece', () => {
  it('returns true for a piece of the other color', () => {
    expect(isOpponentPiece({ piece: BLACK_ROOK, color: 'white' })).toBe(true);
    expect(isOpponentPiece({ piece: WHITE_PAWN, color: 'black' })).toBe(true);
  });

  it('returns false for a piece of the same color', () => {
    expect(isOpponentPiece({ piece: WHITE_PAWN, color: 'white' })).toBe(false);
  });

  it.each([
    ['an empty square', { piece: undefined, color: 'white' }],
    ['a null piece', { piece: null, color: 'white' }],
    ['a missing color', { piece: WHITE_PAWN }],
    ['an unknown color', { piece: WHITE_PAWN, color: 'red' }],
    ['an empty object', {}],
    ['null params', null],
    ['missing params', undefined],
  ])('returns false for %s', (_label, params) => {
    expect(isOpponentPiece(params)).toBe(false);
  });
});

describe('isPromotionMove', () => {
  const BLACK_PAWN = Object.freeze({ type: 'pawn', color: 'black', hasMoved: true });

  it.each([
    ['a white pawn on the eighth rank', { piece: WHITE_PAWN, to: 'a8' }],
    ['a white pawn capturing on the eighth rank', { piece: WHITE_PAWN, to: 'h8' }],
    ['a black pawn on the first rank', { piece: BLACK_PAWN, to: 'c1' }],
  ])('returns true for %s', (_label, params) => {
    expect(isPromotionMove(params)).toBe(true);
  });

  it.each([
    ['a white pawn on the seventh rank', { piece: WHITE_PAWN, to: 'a7' }],
    ['a white pawn on the first rank', { piece: WHITE_PAWN, to: 'a1' }],
    ['a black pawn on the eighth rank', { piece: BLACK_PAWN, to: 'a8' }],
    ['a black pawn on the second rank', { piece: BLACK_PAWN, to: 'a2' }],
    ['a rook on the last rank', { piece: BLACK_ROOK, to: 'a1' }],
    ['an empty square', { piece: null, to: 'a8' }],
    ['a missing piece', { to: 'a8' }],
    ['a pawn of an unknown color', { piece: { type: 'pawn', color: 'red' }, to: 'a8' }],
    ['a pawn of an inherited color', { piece: { type: 'pawn', color: 'toString' }, to: 'a8' }],
    ['a pawn without color', { piece: { type: 'pawn' }, to: 'a8' }],
    ['an uppercase square', { piece: WHITE_PAWN, to: 'A8' }],
    ['a square off the board', { piece: WHITE_PAWN, to: 'i8' }],
    ['a target with more characters', { piece: WHITE_PAWN, to: 'a8q' }],
    ['a target that is not a string', { piece: WHITE_PAWN, to: ['a', '8'] }],
    ['a missing target', { piece: WHITE_PAWN }],
    ['an empty object', {}],
    ['null params', null],
    ['missing params', undefined],
  ])('returns false for %s', (_label, params) => {
    expect(isPromotionMove(params)).toBe(false);
  });
});
