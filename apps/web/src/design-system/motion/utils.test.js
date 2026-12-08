import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE, MOTIONS, REDUCED_MOTION_QUERY } from './constants.js';
import { applyMotion, isMotionReduced, readDeviceReducesMotion } from './utils.js';

/**
 * Makes `matchMedia` answer as a device that asks for reduced motion or not.
 *
 * @param {boolean} reducesMotion Whether the device asks for it.
 */
const stubReducedMotion = (reducesMotion) => {
  vi.stubGlobal('matchMedia', (query) => ({
    matches: query === REDUCED_MOTION_QUERY && reducesMotion,
    media: query,
  }));
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
});

describe('readDeviceReducesMotion', () => {
  it.each([true, false])('reads a device that asks for reduced motion: %s', (reducesMotion) => {
    stubReducedMotion(reducesMotion);

    expect(readDeviceReducesMotion()).toBe(reducesMotion);
  });

  it('keeps every effect without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(readDeviceReducesMotion()).toBe(false);
  });

  it('keeps every effect when the list does not say it matches', () => {
    vi.stubGlobal('matchMedia', () => ({}));

    expect(readDeviceReducesMotion()).toBe(false);
  });
});

describe('applyMotion', () => {
  it('reduces the motion for true', () => {
    expect(applyMotion(true)).toBe(MOTIONS.reduced);
    expect(document.documentElement.getAttribute(MOTION_ATTRIBUTE)).toBe(MOTIONS.reduced);
  });

  it('keeps every effect for false', () => {
    applyMotion(true);

    expect(applyMotion(false)).toBe(MOTIONS.full);
    expect(document.documentElement.getAttribute(MOTION_ATTRIBUTE)).toBe(MOTIONS.full);
  });

  it.each(['true', 1, null, undefined, 'reduced'])('keeps every effect for %j', (value) => {
    expect(applyMotion(value)).toBe(MOTIONS.full);
  });
});

describe('isMotionReduced', () => {
  it('reads the reduced level of <html>, whatever the device', () => {
    stubReducedMotion(false);
    applyMotion(true);

    expect(isMotionReduced()).toBe(true);
  });

  it('reads the full level of <html>, whatever the device', () => {
    stubReducedMotion(true);
    applyMotion(false);

    expect(isMotionReduced()).toBe(false);
  });

  it.each([true, false])('follows the device %s before the app sets the level', (reduces) => {
    stubReducedMotion(reduces);

    expect(isMotionReduced()).toBe(reduces);
  });

  it('follows the device for a level that is not one', () => {
    stubReducedMotion(true);
    document.documentElement.setAttribute(MOTION_ATTRIBUTE, 'none');

    expect(isMotionReduced()).toBe(true);
  });
});
