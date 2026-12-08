import { useId, useRef } from 'react';
import { THEME_CHOICE_LABEL, THEME_CHOICES } from '../constants.js';
import { getNextChoiceIndex } from '../utils.js';
import './ThemeChoice.css';

/**
 * @typedef {object} ThemeChoiceProps
 * @property {string} [value] The theme chosen, one of `THEME_PREFERENCES`; no tile is on for any
 *   other value, and the first one then takes the Tab key.
 * @property {(theme: import('../../../settings/types.js').ThemePreference) => void} [onChange]
 *   Called with the theme of a tile when it is chosen.
 */

/**
 * The « Thème » choice of the settings screen: a group of three Choice tiles of the design system,
 * « Sombre », « Clair » and « Système », the one chosen in brass. As a radio group, only the tile
 * chosen takes the Tab key, and the arrows, Home and End choose another tile and move the focus to
 * it.
 *
 * @param {ThemeChoiceProps} props
 */
export function ThemeChoice({ value, onChange }) {
  const labelId = useId();
  const tileRefs = useRef([]);
  const checkedIndex = THEME_CHOICES.findIndex((choice) => choice.value === value);
  const tabbableIndex = Math.max(checkedIndex, 0);

  /** @param {number} index */
  const choose = (index) => onChange?.(THEME_CHOICES[index].value);

  /** @param {import('react').KeyboardEvent} event */
  const handleKeyDown = (event) => {
    const nextIndex = getNextChoiceIndex({
      key: event.key,
      index: tabbableIndex,
      count: THEME_CHOICES.length,
    });
    if (nextIndex === null) return;
    event.preventDefault();
    choose(nextIndex);
    tileRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="theme-choice">
      <span id={labelId} className="theme-choice__label">
        {THEME_CHOICE_LABEL}
      </span>
      <div
        className="theme-choice__tiles"
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={handleKeyDown}
      >
        {THEME_CHOICES.map((choice, index) => (
          <button
            key={choice.value}
            ref={(tile) => {
              tileRefs.current[index] = tile;
            }}
            type="button"
            role="radio"
            className="ec-choice theme-choice__tile"
            aria-checked={index === checkedIndex}
            tabIndex={index === tabbableIndex ? 0 : -1}
            onClick={() => choose(index)}
          >
            <span className="theme-choice__name">{choice.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
