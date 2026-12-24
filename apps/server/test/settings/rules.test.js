import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  SWITCH_SETTING_KEYS,
  THEME_PREFERENCES,
} from '../../../web/src/settings/constants.js';
import { SETTING_VALUES } from '../../src/settings/constants.js';

describe('the settings that the account keeps', () => {
  it('are those of the app', () => {
    expect(Object.keys(SETTING_VALUES).toSorted()).toEqual(
      Object.keys(DEFAULT_SETTINGS).toSorted()
    );
  });

  it('take the values that the app gives them', () => {
    expect(SETTING_VALUES.theme.toSorted()).toEqual(Object.values(THEME_PREFERENCES).toSorted());
    for (const key of SWITCH_SETTING_KEYS) expect(SETTING_VALUES[key], key).toEqual([true, false]);
  });
});
