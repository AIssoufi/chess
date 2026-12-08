import { useRef } from 'react';
import { getFocusableChoiceIndex, getNextChoiceIndex } from './utils.js';
import './CadencePicker.css';

/**
 * @typedef {object} CadenceOption
 * @property {string} time The time and the increment, such as `'3+2'`.
 * @property {string} name The name of the time control, such as `'Blitz'`.
 */

/**
 * @typedef {object} CadencePickerProps
 * @property {string} [label] The name of the group, which screen readers announce.
 * @property {readonly CadenceOption[]} [options] The time controls to choose from.
 * @property {number} [selectedIndex] The index of the chosen one; none is chosen when it is not
 *   the index of an option.
 * @property {(index: number) => void} [onSelect] Called with the index of the option that a click
 *   or a key chooses.
 */

/**
 * The time controls of the quick game as a radio group of Choice tiles of the design system, the
 * chosen one in brass. It is controlled: the caller keeps the choice. One tile is in the tab order,
 * the chosen one, and the arrows, Home and End choose another one and move the focus to it. Under
 * 720 px, the tiles keep one row that scrolls sideways, as "Mobile accueil" draws it.
 *
 * @param {CadencePickerProps} props
 */
export function CadencePicker({ label = '', options = [], selectedIndex = 0, onSelect }) {
  const choiceRefs = useRef([]);
  const shownOptions = Array.isArray(options) ? options : [];
  const focusableIndex = getFocusableChoiceIndex({
    index: selectedIndex,
    count: shownOptions.length,
  });

  /** @param {import('react').KeyboardEvent} event */
  function handleKeyDown(event) {
    const nextIndex = getNextChoiceIndex({
      key: event.key,
      index: selectedIndex,
      count: shownOptions.length,
    });
    if (nextIndex === null) return;

    event.preventDefault();
    onSelect?.(nextIndex);
    choiceRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="home-cadences" role="radiogroup" aria-label={label} onKeyDown={handleKeyDown}>
      {shownOptions.map(({ time, name }, index) => {
        const isChosen = index === selectedIndex;
        return (
          <button
            key={`${time} ${name}`}
            ref={(node) => {
              choiceRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={isChosen}
            tabIndex={index === focusableIndex ? 0 : -1}
            className="ec-choice"
            onClick={() => onSelect?.(index)}
          >
            {/* The space separates the two parts in the name of the radio; the column of the
                tile lays it out as nothing. */}
            <span className="ec-choice__main">{time}</span>{' '}
            <span className="ec-choice__sub">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
