import { getNextTabIndex, getTabIds } from './utils.js';
import './Tabs.css';

/**
 * @typedef {object} TabItem
 * @property {string} id The id of the tab, unique in the list.
 * @property {string} label Its name.
 */

/**
 * @typedef {object} TabsProps
 * @property {string} [baseId] The id of the list, from `useId`, which the ids of the tabs and of
 *   their panels start with (`getTabIds`); without it, nothing shows.
 * @property {string} [label] The name of the list, for screen readers.
 * @property {readonly TabItem[]} [tabs] The tabs, in order; none by default.
 * @property {string} [selectedId] The id of the selected tab; the first one by default.
 * @property {(id: string) => void} [onSelect] Called with the id of the tab that the player
 *   selects, with a press or the keyboard.
 */

/**
 * The segmented tabs of the design system, which change the view without changing the screen,
 * such as « Se connecter » and « Créer un compte ». The selected tab is the only one the Tab key
 * reaches; the left and right arrows, Home and End select another one and move the focus to it.
 * Each tab controls the panel of `getTabIds`, which the caller renders with `role="tabpanel"`.
 *
 * @param {TabsProps} props
 */
export function Tabs({ baseId, label, tabs = [], selectedId, onSelect }) {
  if (typeof baseId !== 'string' || tabs.length === 0) return null;
  const selectedIndex = Math.max(
    tabs.findIndex((tab) => tab.id === selectedId),
    0
  );

  /** @param {import('react').KeyboardEvent} event */
  const handleKeyDown = (event) => {
    const index = getNextTabIndex({ key: event.key, index: selectedIndex, count: tabs.length });
    if (index === null) return;
    event.preventDefault();
    const nextTab = tabs[index];
    onSelect?.(nextTab.id);
    document.getElementById(getTabIds({ baseId, tabId: nextTab.id }).tab)?.focus();
  };

  return (
    <div className="ec-tabs tabs" role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
      {tabs.map((tab, index) => {
        const ids = getTabIds({ baseId, tabId: tab.id });
        const isSelected = index === selectedIndex;
        return (
          <button
            key={tab.id}
            id={ids.tab}
            type="button"
            className="ec-tab tabs__tab"
            role="tab"
            aria-selected={isSelected}
            aria-controls={ids.panel}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect?.(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
