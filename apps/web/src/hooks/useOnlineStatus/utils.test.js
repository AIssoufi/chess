import { afterEach, describe, expect, it, vi } from 'vitest';
import { readOnlineStatus, subscribeToNetworkReturn, subscribeToOnlineStatus } from './utils.js';

describe('readOnlineStatus', () => {
  it('reads a device with a network as online', () => {
    expect(readOnlineStatus({ onLine: true })).toBe(true);
  });

  it('reads a device without a network as offline', () => {
    expect(readOnlineStatus({ onLine: false })).toBe(false);
  });

  it.each([
    ['a navigator without onLine', {}],
    ['a navigator whose onLine is not a boolean', { onLine: 'no' }],
    ['a navigator whose onLine is 0', { onLine: 0 }],
    ['null', null],
  ])('reads %s as online', (_, navigator) => {
    expect(readOnlineStatus(navigator)).toBe(true);
  });

  it('reads the navigator of the page by default', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    expect(readOnlineStatus()).toBe(false);
    onLine.mockRestore();
  });
});

describe('subscribeToOnlineStatus', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls back when the device loses or finds its network, until it stops', () => {
    const onChange = vi.fn();

    const stop = subscribeToOnlineStatus(onChange);
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
    window.dispatchEvent(new Event('offline'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('does not call back on other events of the window', () => {
    const onChange = vi.fn();

    const stop = subscribeToOnlineStatus(onChange);
    window.dispatchEvent(new Event('resize'));
    stop();

    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['no window', undefined],
    ['a window without addEventListener', {}],
  ])('listens to nothing, and stops without an error, with %s', (_, fakeWindow) => {
    vi.stubGlobal('window', fakeWindow);

    const stop = subscribeToOnlineStatus(vi.fn());

    expect(() => stop()).not.toThrow();
  });
});

describe('subscribeToNetworkReturn', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls back with nothing when the device finds its network, until it stops', () => {
    const onReturn = vi.fn();

    const stop = subscribeToNetworkReturn(onReturn);
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
    expect(onReturn.mock.calls).toEqual([[], []]);

    stop();
    window.dispatchEvent(new Event('online'));
    expect(onReturn).toHaveBeenCalledTimes(2);
  });

  it('does not call back when the device loses its network', () => {
    const onReturn = vi.fn();

    const stop = subscribeToNetworkReturn(onReturn);
    window.dispatchEvent(new Event('offline'));
    stop();

    expect(onReturn).not.toHaveBeenCalled();
  });

  it('listens to nothing, and stops without an error, without a window', () => {
    vi.stubGlobal('window', undefined);

    const stop = subscribeToNetworkReturn(vi.fn());

    expect(() => stop()).not.toThrow();
  });
});
