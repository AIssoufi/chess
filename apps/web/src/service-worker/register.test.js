import { afterEach, describe, expect, it, vi } from 'vitest';
import { SERVICE_WORKER_SCOPE, SERVICE_WORKER_URL } from './constants.js';
import { registerServiceWorker, startServiceWorker } from './register.js';

/** A registration, as a browser gives it once the worker is registered. */
const REGISTRATION = Object.freeze({ scope: 'http://localhost/' });

describe('registerServiceWorker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('registers the worker of the build for the whole site', async () => {
    const container = { register: vi.fn().mockResolvedValue(REGISTRATION) };

    await expect(registerServiceWorker({ container })).resolves.toBe(REGISTRATION);
    expect(container.register).toHaveBeenCalledExactlyOnceWith(SERVICE_WORKER_URL, {
      scope: SERVICE_WORKER_SCOPE,
    });
  });

  it('gives null, with no error, when the browser refuses the worker', async () => {
    const container = { register: vi.fn().mockRejectedValue(new DOMException('Denied')) };

    await expect(registerServiceWorker({ container })).resolves.toBeNull();
  });

  it('gives null when the registration throws at once', async () => {
    const container = {
      register: vi.fn(() => {
        throw new TypeError('Not allowed');
      }),
    };

    await expect(registerServiceWorker({ container })).resolves.toBeNull();
  });

  it.each([
    ['null', null],
    ['an object without register', {}],
    ['a register that is not a function', { register: 'sw.js' }],
    ['a number', 42],
  ])('gives null for a container that is %s', async (_, container) => {
    await expect(registerServiceWorker({ container })).resolves.toBeNull();
  });

  it('uses the container of the browser by default', async () => {
    const register = vi.fn().mockResolvedValue(REGISTRATION);
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    await expect(registerServiceWorker()).resolves.toBe(REGISTRATION);
    expect(register).toHaveBeenCalledOnce();
  });

  it('gives null in a browser without service workers', async () => {
    vi.stubGlobal('navigator', {});

    await expect(registerServiceWorker()).resolves.toBeNull();
  });

  it('gives null where there is no navigator at all', async () => {
    vi.stubGlobal('navigator', undefined);

    await expect(registerServiceWorker()).resolves.toBeNull();
  });
});

/**
 * Makes a window whose document is in a given state, and that keeps its `load` listeners.
 *
 * @param {string} readyState The `readyState` of its document.
 * @returns {{ document: { readyState: string }, addEventListener: import('vitest').Mock,
 *   fireLoad: () => void }} The window, and what fires its `load` event.
 */
function makeWindow(readyState) {
  const listeners = [];
  const addEventListener = vi.fn((type, listener) => {
    if (type === 'load') listeners.push(listener);
  });
  return {
    document: { readyState },
    addEventListener,
    fireLoad: () => listeners.forEach((listener) => listener()),
  };
}

describe('startServiceWorker', () => {
  it('registers at once in a build whose page has loaded', () => {
    const register = vi.fn();
    const target = makeWindow('complete');

    expect(startServiceWorker({ isProduction: true, target, register })).toBe(true);
    expect(register).toHaveBeenCalledOnce();
    expect(target.addEventListener).not.toHaveBeenCalled();
  });

  it.each(['loading', 'interactive'])(
    'waits for the load event of a page that is %s',
    (readyState) => {
      const register = vi.fn();
      const target = makeWindow(readyState);

      expect(startServiceWorker({ isProduction: true, target, register })).toBe(true);
      expect(register).not.toHaveBeenCalled();
      expect(target.addEventListener).toHaveBeenCalledWith('load', expect.any(Function), {
        once: true,
      });

      target.fireLoad();
      expect(register).toHaveBeenCalledOnce();
    }
  );

  it('waits for the load event of a window without a document', () => {
    const register = vi.fn();
    const target = { addEventListener: vi.fn() };

    expect(startServiceWorker({ isProduction: true, target, register })).toBe(true);
    expect(register).not.toHaveBeenCalled();
    expect(target.addEventListener).toHaveBeenCalledOnce();
  });

  it.each([
    ['false', false],
    ['undefined', undefined],
    ['a truthy string', 'true'],
  ])('does nothing when isProduction is %s', (_, isProduction) => {
    const register = vi.fn();
    const target = makeWindow('complete');

    expect(startServiceWorker({ isProduction, target, register })).toBe(false);
    expect(register).not.toHaveBeenCalled();
    expect(target.addEventListener).not.toHaveBeenCalled();
  });

  it.each([
    ['null', null],
    ['an object without addEventListener', { document: { readyState: 'complete' } }],
  ])('does nothing without a window: %s', (_, target) => {
    const register = vi.fn();

    expect(startServiceWorker({ isProduction: true, target, register })).toBe(false);
    expect(register).not.toHaveBeenCalled();
  });

  it('does nothing under the tests, which run in the mode of a dev server', () => {
    const register = vi.fn();

    expect(startServiceWorker({ register })).toBe(false);
    expect(register).not.toHaveBeenCalled();
  });

  it('registers the worker of the build with registerServiceWorker by default', async () => {
    const register = vi.fn().mockResolvedValue(REGISTRATION);
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    expect(startServiceWorker({ isProduction: true, target: makeWindow('complete') })).toBe(true);
    await vi.waitFor(() => expect(register).toHaveBeenCalledOnce());
    vi.unstubAllGlobals();
  });
});
