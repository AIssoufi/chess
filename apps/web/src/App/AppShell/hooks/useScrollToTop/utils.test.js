import { describe, expect, it, vi } from 'vitest';
import { NAVIGATION_ENTRY_TYPE, READER_MOVE_EVENTS } from './constants.js';
import { isFreshPageLoad, readTargetId, whenFontsLoadUnmoved } from './utils.js';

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

/**
 * Waits for the fonts of a test, with an event target to send the moves of the reader to.
 *
 * @param {unknown} [fonts] The `document.fonts` of the test; fonts still loading by default.
 */
function waitForFonts(fonts) {
  const { promise, resolve, reject } = Promise.withResolvers();
  const eventTarget = new EventTarget();
  const removeEventListener = vi.spyOn(eventTarget, 'removeEventListener');
  const callback = vi.fn();
  whenFontsLoadUnmoved({ fonts: fonts ?? { ready: promise }, eventTarget, callback });
  return { resolve, reject, eventTarget, removeEventListener, callback };
}

describe('whenFontsLoadUnmoved', () => {
  it('waits for the fonts, then calls back once', async () => {
    const { resolve, callback } = waitForFonts();
    await Promise.resolve();
    expect(callback).not.toHaveBeenCalled();

    resolve();

    await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());
  });

  it('calls back when the fonts fail to load, since the fallback font stays', async () => {
    const { reject, callback } = waitForFonts();

    reject(new Error('network'));

    await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());
  });

  it('calls back at once when the fonts have already loaded', async () => {
    const callback = vi.fn();

    whenFontsLoadUnmoved({
      fonts: { ready: Promise.resolve() },
      eventTarget: new EventTarget(),
      callback,
    });

    await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());
  });

  it.each(READER_MOVE_EVENTS)(
    'does not call back once the reader has moved the page by a %s',
    async (type) => {
      const { resolve, eventTarget, removeEventListener, callback } = waitForFonts();

      eventTarget.dispatchEvent(new Event(type));
      resolve();
      await vi.waitFor(() => expect(removeEventListener).toHaveBeenCalled());

      expect(callback).not.toHaveBeenCalled();
    }
  );

  it('stops listening to the reader once the fonts have loaded', async () => {
    const { resolve, removeEventListener, callback } = waitForFonts();

    resolve();
    await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());

    expect(removeEventListener.mock.calls.map(([type]) => type)).toEqual([...READER_MOVE_EVENTS]);
  });

  it.each([
    ['a browser without the Font Loading API', undefined],
    ['null', null],
    ['an object without its promise', {}],
    ['a promise that is a number', { ready: 42 }],
    ['a promise without its method', { ready: {} }],
    ['a string', 'fonts'],
  ])('neither listens nor calls back for %s', async (_case, fonts) => {
    const eventTarget = new EventTarget();
    const addEventListener = vi.spyOn(eventTarget, 'addEventListener');
    const callback = vi.fn();

    whenFontsLoadUnmoved({ fonts, eventTarget, callback });
    await Promise.resolve();

    expect(addEventListener).not.toHaveBeenCalled();
    expect(callback).not.toHaveBeenCalled();
  });
});
