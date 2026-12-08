import { describe, expect, it } from 'vitest';
import { PIECE_GLYPHS, TEXT_PRESENTATION_SELECTOR } from '../constants/pieces.js';
import { toPieceGlyph } from './pieces.js';

describe('toPieceGlyph', () => {
  it.each(Object.entries(PIECE_GLYPHS))('draws a %s with its solid glyph', (type, glyph) => {
    expect(toPieceGlyph(type)).toBe(`${glyph}${TEXT_PRESENTATION_SELECTOR}`);
  });

  it.each([
    ['king', '♚'],
    ['queen', '♛'],
    ['rook', '♜'],
    ['bishop', '♝'],
    ['knight', '♞'],
    ['pawn', '♟'],
  ])('draws a %s with the solid glyph of Unicode, whatever its color', (type, glyph) => {
    expect([...toPieceGlyph(type)][0]).toBe(glyph);
  });

  it('asks for the text presentation of the glyph', () => {
    expect([...toPieceGlyph('pawn')].at(-1).codePointAt(0)).toBe(0xfe0e);
  });

  it.each([
    ['an unknown type', 'dragon'],
    ['an inherited key', 'toString'],
    ['a type in capitals', 'KNIGHT'],
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['a number', 1],
    ['an object', { type: 'knight' }],
  ])('gives an empty string for %s', (_case, type) => {
    expect(toPieceGlyph(type)).toBe('');
  });
});
