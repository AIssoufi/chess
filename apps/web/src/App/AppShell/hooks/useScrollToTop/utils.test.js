import { describe, expect, it } from 'vitest';
import { NAVIGATION_ENTRY_TYPE } from './constants.js';
import { isFreshPageLoad, readTargetId } from './utils.js';

/**
 * Builds a `performance` object that lists the given entries of the load of the page.
 *
 * @param {unknown} entries What `getEntriesByType` gives back.
 */
function timingWith(entries) {
  return { getEntriesByType: (type) => (type === NAVIGATION_ENTRY_TYPE ? entries : []) };
}

describe('isFreshPageLoad', () => {
  it('reads a load by a link or a typed address as fresh', () => {
    expect(isFreshPageLoad(timingWith([{ type: 'navigate' }]))).toBe(true);
  });

  it.each(['reload', 'back_forward', 'prerender', '', undefined])(
    'reads a load of type %s as not fresh',
    (type) => {
      expect(isFreshPageLoad(timingWith([{ type }]))).toBe(false);
    }
  );

  it.each([
    ['no entry', []],
    ['an entry that is not an object', [null]],
    ['a value that is not a list', { type: 'navigate' }],
    ['nothing', undefined],
  ])('reads %s as not fresh', (_case, entries) => {
    expect(isFreshPageLoad(timingWith(entries))).toBe(false);
  });

  it.each([
    ['a browser without the Performance API', undefined],
    ['null', null],
    ['an object without its method', {}],
    ['a method that is not a function', { getEntriesByType: [] }],
  ])('reads %s as not fresh', (_case, timing) => {
    expect(isFreshPageLoad(timing)).toBe(false);
  });
});

describe('readTargetId', () => {
  it.each([
    ['#cookies', 'cookies'],
    ['#a', 'a'],
    ['#vos-droits', 'vos-droits'],
  ])('reads %s as the id %s', (hash, id) => {
    expect(readTargetId(hash)).toBe(id);
  });

  it('decodes an id written with percent signs', () => {
    expect(readTargetId('#d%C3%A9but')).toBe('début');
  });

  it('keeps an id badly encoded as it is written', () => {
    expect(readTargetId('#100%')).toBe('100%');
  });

  it('reads only the first # as the mark of the fragment', () => {
    expect(readTargetId('##jeu')).toBe('#jeu');
  });

  it.each([
    ['an address without a fragment', ''],
    ['a # alone', '#'],
    ['a value without its #', 'cookies'],
    ['undefined', undefined],
    ['null', null],
    ['a number', 1],
    ['an object', { hash: '#cookies' }],
  ])('reads %s as no target', (_case, hash) => {
    expect(readTargetId(hash)).toBe('');
  });
});
