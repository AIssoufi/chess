import { TAB_KEYS } from './constants.js';

/**
 * Builds the ids of a tab and of its panel, so that each one names the other.
 *
 * @param {object} params
 * @param {string} params.baseId The id of the tab list, from `useId`.
 * @param {string} params.tabId The id of the tab, such as `connexion`.
 * @returns {{ tab: string, panel: string }} The ids of the tab and of its panel.
 * @example
 * getTabIds({ baseId: ':r1:', tabId: 'connexion' });
 * // { tab: ':r1:-connexion-tab', panel: ':r1:-connexion-panel' }
 */
export function getTabIds({ baseId, tabId }) {
  return { tab: `${baseId}-${tabId}-tab`, panel: `${baseId}-${tabId}-panel` };
}

/**
 * Finds the tab that a key selects from the current one: the arrows go round, Home and End reach
 * the ends.
 *
 * @param {object} params
 * @param {string} params.key The key pressed.
 * @param {number} params.index The index of the selected tab.
 * @param {number} params.count The number of tabs.
 * @returns {number | null} The index of the tab to select, or `null` for another key or no tabs.
 * @example
 * getNextTabIndex({ key: 'ArrowRight', index: 1, count: 2 }); // 0
 */
export function getNextTabIndex({ key, index, count }) {
  if (!Number.isInteger(count) || count < 1) return null;
  const current = Number.isInteger(index) && index >= 0 ? index : 0;
  switch (key) {
    case TAB_KEYS.previous:
      return (current - 1 + count) % count;
    case TAB_KEYS.next:
      return (current + 1) % count;
    case TAB_KEYS.first:
      return 0;
    case TAB_KEYS.last:
      return count - 1;
    default:
      return null;
  }
}
