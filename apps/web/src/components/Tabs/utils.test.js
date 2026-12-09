import { describe, expect, it } from 'vitest';
import { getNextTabIndex, getTabIds } from './utils.js';

describe('getTabIds', () => {
  it('names a tab and its panel after the list', () => {
    expect(getTabIds({ baseId: ':r1:', tabId: 'connexion' })).toEqual({
      tab: ':r1:-connexion-tab',
      panel: ':r1:-connexion-panel',
    });
  });
});

describe('getNextTabIndex', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowRight', 1, 0],
    ['ArrowLeft', 1, 0],
    ['ArrowLeft', 0, 1],
    ['Home', 1, 0],
    ['End', 0, 1],
  ])('moves with %s from tab %i to tab %i of two', (key, index, next) => {
    expect(getNextTabIndex({ key, index, count: 2 })).toBe(next);
  });

  it.each([['Enter'], ['ArrowDown'], [''], [undefined]])('ignores the key %j', (key) => {
    expect(getNextTabIndex({ key, index: 0, count: 2 })).toBeNull();
  });

  it.each([[0], [-1], [1.5], [Number.NaN], [undefined]])('moves nowhere among %j tabs', (count) => {
    expect(getNextTabIndex({ key: 'ArrowRight', index: 0, count })).toBeNull();
  });

  it.each([[-1], [Number.NaN], [undefined]])(
    'starts from the first tab for an index %j',
    (index) => {
      expect(getNextTabIndex({ key: 'ArrowRight', index, count: 3 })).toBe(1);
    }
  );

  it('stays on a single tab', () => {
    expect(getNextTabIndex({ key: 'ArrowRight', index: 0, count: 1 })).toBe(0);
  });
});
