import { describe, expect, it } from 'vitest';
import { getDisplayName, getInitial, getMenuLabel, getNextMenuIndex } from './utils.js';

describe('getInitial', () => {
  it.each([
    [{ pseudo: 'issoufi', email: 'adam@exemple.fr' }, 'I'],
    [{ pseudo: 'élodie' }, 'É'],
    [{ pseudo: '  zoé ' }, 'Z'],
    [{ pseudo: '', email: 'adam@exemple.fr' }, 'A'],
    [{ pseudo: '   ', email: 'adam@exemple.fr' }, 'A'],
    [{ pseudo: 42, email: 'adam@exemple.fr' }, 'A'],
    [{ pseudo: '_dev' }, '_'],
  ])('gives the letter of %j', (account, initial) => {
    expect(getInitial(account)).toBe(initial);
  });

  it.each([[{}], [{ pseudo: null, email: '' }], [null], [undefined]])(
    'gives ? for %j',
    (account) => {
      expect(getInitial(account)).toBe('?');
    }
  );
});

describe('getDisplayName', () => {
  it.each([
    [{ pseudo: 'Issoufi', email: 'adam@exemple.fr' }, 'Issoufi'],
    [{ pseudo: ' Issoufi ' }, 'Issoufi'],
    [{ pseudo: '', email: 'adam@exemple.fr' }, 'adam@exemple.fr'],
    [{}, ''],
    [null, ''],
  ])('names %j', (account, name) => {
    expect(getDisplayName(account)).toBe(name);
  });
});

describe('getNextMenuIndex', () => {
  it.each([
    ['ArrowDown', 0, 1],
    ['ArrowDown', 1, 0],
    ['ArrowDown', -1, 0],
    ['ArrowUp', 1, 0],
    ['ArrowUp', 0, 1],
    ['ArrowUp', -1, 1],
    ['Home', 1, 0],
    ['End', 0, 1],
  ])('moves with %s from item %i to item %i of two', (key, index, next) => {
    expect(getNextMenuIndex({ key, index, count: 2 })).toBe(next);
  });

  it.each([['Enter'], ['Escape'], ['ArrowRight'], [undefined]])('ignores the key %j', (key) => {
    expect(getNextMenuIndex({ key, index: 0, count: 2 })).toBeNull();
  });

  it.each([[0], [-2], [Number.NaN], [undefined]])('moves nowhere among %j items', (count) => {
    expect(getNextMenuIndex({ key: 'ArrowDown', index: 0, count })).toBeNull();
  });

  it.each([[Number.NaN], [undefined], [-5]])(
    'starts outside the items for an index %j',
    (index) => {
      expect(getNextMenuIndex({ key: 'ArrowDown', index, count: 3 })).toBe(0);
    }
  );
});

describe('getMenuLabel', () => {
  it('names the menu after the pseudo shown', () => {
    expect(getMenuLabel('Issoufi')).toBe('Issoufi, menu du compte');
  });

  it.each([[''], [null], [42]])('names the menu alone for %j', (name) => {
    expect(getMenuLabel(name)).toBe('Menu du compte');
  });
});
