import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_VERSION, SWITCH_SETTING_KEYS } from './constants.js';
import { stubDeviceMedia } from './test-utils.js';
import {
  getReducesMotion,
  getShownTheme,
  isSettingValue,
  isThemePreference,
  mergeSettings,
  parseStoredSettings,
  pickSettings,
  readDevicePreferences,
  serializeSettings,
} from './utils.js';

/** Values that fit no setting, such as a former version or a player may have left. */
const BAD_VALUES = Object.freeze(['true', 'Dark', '', 0, 1, null, undefined, NaN, {}, []]);

/** Settings where every switch is the other way round from a first visit, and the theme light. */
const FLIPPED_SETTINGS = Object.freeze({
  theme: 'light',
  showsCoordinates: false,
  showsLegalMoves: false,
  autoQueen: true,
  flipsBoardInLocalGame: true,
  reducesMotion: true,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isThemePreference', () => {
  it.each(['dark', 'light', 'system'])('accepts %s', (value) => {
    expect(isThemePreference(value)).toBe(true);
  });

  it.each([...BAD_VALUES, 'System', ' light', 'auto'])('refuses %j', (value) => {
    expect(isThemePreference(value)).toBe(false);
  });
});

describe('isSettingValue', () => {
  it.each(['dark', 'light', 'system'])('accepts the theme %s', (value) => {
    expect(isSettingValue({ key: 'theme', value })).toBe(true);
  });

  it.each([true, false])('refuses %s as a theme', (value) => {
    expect(isSettingValue({ key: 'theme', value })).toBe(false);
  });

  it.each(SWITCH_SETTING_KEYS)('accepts true and false for %s', (key) => {
    expect(isSettingValue({ key, value: true })).toBe(true);
    expect(isSettingValue({ key, value: false })).toBe(true);
  });

  it.each(BAD_VALUES)('refuses %j for a switch', (value) => {
    expect(isSettingValue({ key: 'showsCoordinates', value })).toBe(false);
  });

  it.each(['confirmsMoves', 'boardColors', '', null, undefined, 'toString', 'version'])(
    'refuses any value for the unknown setting %j',
    (key) => {
      expect(isSettingValue({ key, value: true })).toBe(false);
    }
  );

  it('refuses a call without parameters', () => {
    expect(isSettingValue()).toBe(false);
  });
});

describe('pickSettings', () => {
  it('keeps every setting whose value fits', () => {
    expect(pickSettings(FLIPPED_SETTINGS)).toEqual(FLIPPED_SETTINGS);
  });

  it('leaves out an unknown field and a value that does not fit', () => {
    const value = { theme: 'light', autoQueen: 'yes', showsCoordinates: null, sounds: true };

    expect(pickSettings(value)).toEqual({ theme: 'light' });
  });

  it.each([undefined, null, 'theme', 3, true, [], ['theme'], {}])(
    'gives an empty object for %j',
    (value) => {
      expect(pickSettings(value)).toEqual({});
    }
  );
});

describe('mergeSettings', () => {
  it('gives the settings of a first visit without parameters', () => {
    expect(mergeSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('applies each change that fits its setting', () => {
    expect(mergeSettings({ settings: DEFAULT_SETTINGS, changes: FLIPPED_SETTINGS })).toEqual(
      FLIPPED_SETTINGS
    );
  });

  it('keeps the base for the settings that do not change', () => {
    const settings = mergeSettings({ settings: FLIPPED_SETTINGS, changes: { autoQueen: false } });

    expect(settings).toEqual({ ...FLIPPED_SETTINGS, autoQueen: false });
  });

  it.each(BAD_VALUES)('leaves out the change %j, which fits no setting', (value) => {
    const changes = { theme: value, showsCoordinates: value };

    expect(mergeSettings({ settings: FLIPPED_SETTINGS, changes })).toEqual(FLIPPED_SETTINGS);
  });

  it('leaves out an unknown setting', () => {
    const settings = mergeSettings({ settings: DEFAULT_SETTINGS, changes: { soundsOn: false } });

    expect(settings).toEqual(DEFAULT_SETTINGS);
    expect(settings).not.toHaveProperty('soundsOn');
  });

  it.each([null, undefined, 'light', 1, ['theme']])(
    'changes nothing for the changes %j',
    (value) => {
      expect(mergeSettings({ settings: FLIPPED_SETTINGS, changes: value })).toEqual(
        FLIPPED_SETTINGS
      );
    }
  );

  it.each([null, 'settings', []])('starts from a first visit for the base %j', (settings) => {
    expect(mergeSettings({ settings, changes: { autoQueen: true } })).toEqual({
      ...DEFAULT_SETTINGS,
      autoQueen: true,
    });
  });

  it('takes the value of a first visit for a field of the base that does not fit', () => {
    const settings = mergeSettings({ settings: { ...FLIPPED_SETTINGS, theme: 'sepia' } });

    expect(settings).toEqual({ ...FLIPPED_SETTINGS, theme: DEFAULT_SETTINGS.theme });
  });

  it('gives frozen settings', () => {
    expect(Object.isFrozen(mergeSettings())).toBe(true);
  });
});

describe('parseStoredSettings', () => {
  /** The switches of a first visit, which the kept object holds. */
  const defaultSwitches = Object.fromEntries(
    SWITCH_SETTING_KEYS.map((key) => [key, DEFAULT_SETTINGS[key]])
  );

  it('reads what serializeSettings wrote', () => {
    const { theme, ...switches } = FLIPPED_SETTINGS;

    expect(theme).toBe('light');
    expect(parseStoredSettings(serializeSettings(FLIPPED_SETTINGS))).toEqual(switches);
  });

  it.each([null, undefined, '', 'yes', '{', '{"autoQueen":tru}', 42])(
    'gives the switches of a first visit for the kept text %j',
    (text) => {
      expect(parseStoredSettings(text)).toEqual(defaultSwitches);
    }
  );

  it.each(['null', '[]', '[true,false]', '"autoQueen"', 'true', '12'])(
    'gives the switches of a first visit for %s, which is not an object',
    (text) => {
      expect(parseStoredSettings(text)).toEqual(defaultSwitches);
    }
  );

  it('keeps the valid fields of an object of an older shape, without a version', () => {
    const text = JSON.stringify({ showsCoordinates: false, autoQueen: true });

    expect(parseStoredSettings(text)).toEqual({
      ...defaultSwitches,
      showsCoordinates: false,
      autoQueen: true,
    });
  });

  it('leaves out the fields of settings removed since, and the theme', () => {
    const text = JSON.stringify({
      version: 0,
      sounds: false,
      confirmsMoves: true,
      theme: 'light',
      reducesMotion: true,
    });

    expect(parseStoredSettings(text)).toEqual({ ...defaultSwitches, reducesMotion: true });
  });

  it('reads an object of a later version field by field', () => {
    const text = JSON.stringify({
      version: SETTINGS_VERSION + 1,
      showsLegalMoves: false,
      boardColors: 'wood',
    });

    expect(parseStoredSettings(text)).toEqual({ ...defaultSwitches, showsLegalMoves: false });
  });

  it('takes the value of a first visit for each field that does not fit', () => {
    const text = JSON.stringify({
      showsCoordinates: 'false',
      showsLegalMoves: 0,
      autoQueen: null,
      flipsBoardInLocalGame: {},
      reducesMotion: true,
    });

    expect(parseStoredSettings(text)).toEqual({ ...defaultSwitches, reducesMotion: true });
  });
});

describe('serializeSettings', () => {
  it('writes the version and every switch, without the theme', () => {
    expect(JSON.parse(serializeSettings(FLIPPED_SETTINGS))).toEqual({
      version: SETTINGS_VERSION,
      showsCoordinates: false,
      showsLegalMoves: false,
      autoQueen: true,
      flipsBoardInLocalGame: true,
      reducesMotion: true,
    });
  });
});

describe('readDevicePreferences', () => {
  it.each([
    [true, true, { theme: 'light', reducesMotion: true }],
    [false, false, { theme: 'dark', reducesMotion: false }],
  ])('reads a device light %s, reducing motion %s', (isLight, reducesMotion, preferences) => {
    stubDeviceMedia({ isLight, reducesMotion });

    expect(readDevicePreferences()).toEqual(preferences);
  });

  it('reads a dark device that keeps every effect without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(readDevicePreferences()).toEqual({ theme: 'dark', reducesMotion: false });
  });
});

describe('getShownTheme', () => {
  it.each([
    ['system', 'light', 'light'],
    ['system', 'dark', 'dark'],
    ['dark', 'light', 'dark'],
    ['light', 'dark', 'light'],
  ])('shows, for the choice %s on a %s device, the %s theme', (theme, deviceTheme, shown) => {
    const state = { settings: { theme }, device: { theme: deviceTheme } };

    expect(getShownTheme(state)).toBe(shown);
  });
});

describe('getReducesMotion', () => {
  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
    [true, true, true],
  ])('reduces the motion for the setting %s on a device asking %s: %s', (setting, asked, shown) => {
    const state = { settings: { reducesMotion: setting }, device: { reducesMotion: asked } };

    expect(getReducesMotion(state)).toBe(shown);
  });
});
