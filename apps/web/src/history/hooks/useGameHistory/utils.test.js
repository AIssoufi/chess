import { describe, expect, it } from 'vitest';
import { countLoadedGames, getNextCursor } from './utils.js';

const FIRST_PAGE = Object.freeze({ games: [{ id: 'a' }, { id: 'b' }], total: 3 });
const LAST_PAGE = Object.freeze({ games: [{ id: 'c' }], total: 3 });

describe('countLoadedGames', () => {
  it.each([
    ['no page', [], 0],
    ['an empty page', [{ games: [], total: 0 }], 0],
    ['two pages', [FIRST_PAGE, LAST_PAGE], 3],
  ])('counts the games of %s', (_case, pages, count) => {
    expect(countLoadedGames(pages)).toBe(count);
  });
});

describe('getNextCursor', () => {
  it('gives the last game read while the account holds others', () => {
    expect(getNextCursor(FIRST_PAGE, [FIRST_PAGE])).toBe('b');
  });

  it('gives nothing once every game is read', () => {
    expect(getNextCursor(LAST_PAGE, [FIRST_PAGE, LAST_PAGE])).toBeUndefined();
  });

  it('gives nothing for an account without any game', () => {
    const page = { games: [], total: 0 };
    expect(getNextCursor(page, [page])).toBeUndefined();
  });

  it('gives nothing after an empty page, even when the total grew meanwhile', () => {
    const page = { games: [], total: 4 };
    expect(getNextCursor(page, [FIRST_PAGE, page])).toBeUndefined();
  });
});
