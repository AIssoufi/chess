import { useSyncExternalStore } from 'react';
import { settingsStore } from '../../store.js';

/**
 * Reads the settings of the visitor and the wishes of the device, and renders the component again
 * whenever they change, from any screen, the device or another tab. Change them with
 * `updateSettings` of `settings/store.js`.
 *
 * @returns {Readonly<import('../../types.js').SettingsState>} The settings and the device.
 */
export function useSettings() {
  return useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getState,
    settingsStore.getState
  );
}
