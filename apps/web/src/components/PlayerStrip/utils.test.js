import { describe, expect, it } from 'vitest';
import { findCapturedPiece, getCapturedKeys, getStripClassName } from './utils.js';

/**
 * Builds the strips of both players, each with its pieces taken, as `PlayerStrip` lays them out.
 *
 * @returns {HTMLElement} The element that holds them.
 */
function createStrips() {
  const root = document.createElement('section');
  root.innerHTML = `
    <div class="player-strip" data-color="black">
      <span data-captured-type="pawn"></span>
    </div>
    <div class="player-strip" data-color="white">
      <span data-captured-type="pawn" id="first-pawn"></span>
      <span data-captured-type="pawn" id="last-pawn"></span>
      <span data-captured-type="knight" id="knight"></span>
    </div>`;
  return root;
}

describe('getStripClassName', () => {
  it('builds the classes of an inactive strip without params', () => {
    expect(getStripClassName()).toBe('ec-player player-strip');
    expect(getStripClassName({})).toBe('ec-player player-strip');
  });

  it('adds the brass border on the turn of the player', () => {
    expect(getStripClassName({ isActive: true })).toBe('ec-player ec-player--active player-strip');
  });

  it('adds the compact padding, alone or on the turn of the player', () => {
    expect(getStripClassName({ isCompact: true })).toBe(
      'ec-player player-strip player-strip--compact'
    );
    expect(getStripClassName({ isActive: true, isCompact: true })).toBe(
      'ec-player ec-player--active player-strip player-strip--compact'
    );
  });

  it.each([1, 'true', {}, null, undefined, Number.NaN])('counts only true, not %j', (value) => {
    expect(getStripClassName({ isActive: value, isCompact: value })).toBe('ec-player player-strip');
  });
});

describe('getCapturedKeys', () => {
  it('counts the pieces of each type before each piece', () => {
    expect(getCapturedKeys(['pawn', 'pawn', 'knight', 'pawn'])).toEqual([
      'pawn-0',
      'pawn-1',
      'knight-0',
      'pawn-2',
    ]);
  });

  it('keeps the key of each piece when one is taken among them', () => {
    const before = getCapturedKeys(['pawn', 'rook']);

    const after = getCapturedKeys(['pawn', 'knight', 'rook']);

    expect(after).toEqual([before[0], 'knight-0', before[1]]);
  });

  it('gives no key without a piece taken', () => {
    expect(getCapturedKeys([])).toEqual([]);
  });
});

describe('findCapturedPiece', () => {
  it('finds the last glyph of the type in the strip of the player who took it', () => {
    const root = createStrips();

    expect(findCapturedPiece({ root, color: 'white', type: 'pawn' }).id).toBe('last-pawn');
    expect(findCapturedPiece({ root, color: 'white', type: 'knight' }).id).toBe('knight');
  });

  it('never takes a glyph of the strip of the other player', () => {
    const root = createStrips();

    const glyph = findCapturedPiece({ root, color: 'black', type: 'pawn' });

    expect(glyph.closest('.player-strip').dataset.color).toBe('black');
  });

  it.each([
    ['a type the strip does not show', { color: 'white', type: 'queen' }],
    ['a color without a strip', { color: 'green', type: 'pawn' }],
    ['no color nor type', {}],
  ])('finds nothing for %s', (_, params) => {
    expect(findCapturedPiece({ root: createStrips(), ...params })).toBeNull();
  });

  it.each([
    ['no root', null],
    ['a root that is not an element', 'section'],
  ])('finds nothing with %s', (_, root) => {
    expect(findCapturedPiece({ root, color: 'white', type: 'pawn' })).toBeNull();
  });
});
