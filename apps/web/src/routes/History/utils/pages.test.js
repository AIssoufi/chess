import { describe, expect, it } from 'vitest';
import { getPagesView } from './pages.js';

describe('getPagesView', () => {
  it('gives one page to ten games, without a neighbor', () => {
    expect(getPagesView({ wantedIndex: 0, loadedCount: 1, total: 10, hasMore: false })).toEqual({
      shownIndex: 0,
      pageCount: 1,
      hasPrevious: false,
      hasNext: false,
      isNextLoaded: false,
    });
  });

  it('gives a second page to the eleventh game, before it is read', () => {
    expect(getPagesView({ wantedIndex: 0, loadedCount: 1, total: 11, hasMore: true })).toEqual({
      shownIndex: 0,
      pageCount: 2,
      hasPrevious: false,
      hasNext: true,
      isNextLoaded: false,
    });
  });

  it('stays on the last page read until the page wanted comes', () => {
    expect(
      getPagesView({ wantedIndex: 1, loadedCount: 1, total: 11, hasMore: true })
    ).toMatchObject({ shownIndex: 0, hasPrevious: false, hasNext: true });
  });

  it('shows the page wanted once it is read', () => {
    expect(
      getPagesView({ wantedIndex: 1, loadedCount: 2, total: 11, hasMore: false })
    ).toMatchObject({ shownIndex: 1, pageCount: 2, hasPrevious: true, hasNext: false });
  });

  it('knows that the next page is read after a return to the one before', () => {
    expect(
      getPagesView({ wantedIndex: 0, loadedCount: 2, total: 25, hasMore: true })
    ).toMatchObject({ pageCount: 3, hasNext: true, isNextLoaded: true });
  });

  it('counts the pages read once there is nothing more, whatever the total says', () => {
    expect(
      getPagesView({ wantedIndex: 1, loadedCount: 2, total: 21, hasMore: false })
    ).toMatchObject({ pageCount: 2, hasNext: false });
  });

  it('gives one page to a history without any page', () => {
    expect(getPagesView({ wantedIndex: 0, loadedCount: 0, total: 0, hasMore: false })).toEqual({
      shownIndex: 0,
      pageCount: 1,
      hasPrevious: false,
      hasNext: false,
      isNextLoaded: false,
    });
  });
});
