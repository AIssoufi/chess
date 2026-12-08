import { describe, expect, it } from 'vitest';
import { TEXT_PRESENTATION_SELECTOR } from '../constants.js';
import { BEFORE_PROMOTION, playGame } from '../test-utils.js';
import { getCapturedTypes, getMaterialAdvantage, getPieceGlyph } from './utils.js';

describe('getPieceGlyph', () => {
  it('gives the solid glyph of a type, in its text style', () => {
    expect(getPieceGlyph('knight')).toBe(`♞${TEXT_PRESENTATION_SELECTOR}`);
    expect(getPieceGlyph('king')).toBe(`♚${TEXT_PRESENTATION_SELECTOR}`);
  });

  it.each([
    ['an unknown type', 'dragon'],
    ['a key of the prototype', 'toString'],
    ['a value that is not a string', 7],
    ['undefined', undefined],
  ])('gives an empty glyph for %s', (_case, type) => {
    expect(getPieceGlyph(type)).toBe('');
  });
});

describe('getCapturedTypes', () => {
  it('lists the pieces a color took, the pawns first', () => {
    const { moves } = playGame([...BEFORE_PROMOTION, 'b7a8q']);

    expect(getCapturedTypes({ moves, color: 'white' })).toEqual(['pawn', 'pawn', 'bishop', 'rook']);
    expect(getCapturedTypes({ moves, color: 'black' })).toEqual([]);
  });

  it('lists nothing without captures', () => {
    expect(getCapturedTypes({ moves: [], color: 'white' })).toEqual([]);
  });
});

describe('getMaterialAdvantage', () => {
  it('counts the material of the board, a promotion included', () => {
    const { view } = playGame([...BEFORE_PROMOTION, 'b7a8q']);

    // White took two pawns, a bishop and a rook, and turned a pawn into a queen: 10 + 8.
    expect(getMaterialAdvantage({ pieces: view.pieces, color: 'white' })).toBe(18);
    expect(getMaterialAdvantage({ pieces: view.pieces, color: 'black' })).toBe(-18);
  });

  it('counts nothing at the start, nor on an empty board', () => {
    expect(getMaterialAdvantage({ pieces: playGame().view.pieces, color: 'white' })).toBe(0);
    expect(getMaterialAdvantage({ pieces: {}, color: 'white' })).toBe(0);
  });

  it('counts an unknown piece as nothing', () => {
    const pieces = { e4: { type: 'dragon', color: 'white' } };

    expect(getMaterialAdvantage({ pieces, color: 'white' })).toBe(0);
  });
});
