import { useRef } from 'react';
import { getFocusableChoiceIndex, getNextChoiceIndex } from './utils.js';

/**
 * @typedef {object} ChoiceOption
 * @property {string} id A key of the option, unique in the group.
 * @property {import('react').ReactNode} main The first line of the tile, such as `4`.
 * @property {import('react').ReactNode} [sub] The second line of the tile, such as `Blancs`.
 * @property {string} [label] What screen readers call the option, in place of the text of its
 *   tile, such as `Niveau 4, Joueur de club`.
 */

/**
 * @typedef {object} ChoiceGroupProps
 * @property {string} [label] The name of the group, which screen readers announce.
 * @property {readonly ChoiceOption[]} [options] The options to choose from.
 * @property {number} [selectedIndex] The index of the chosen one; none is chosen when it is not
 *   the index of an option.
 * @property {(index: number) => void} [onSelect] Called with the index of the option that a click
 *   or a key chooses.
 * @property {string} [className] The classes that lay the tiles out, beside `choice-group`.
 */

/**
 * A single choice as a radio group of Choice tiles of the design system
 * (docs/design/system/components/Choice), the chosen one in brass: a level of the computer, a
 * color. It is controlled: the caller keeps the choice. One tile is in the tab order, the chosen
 * one, and the arrows, Home and End choose another one and move the focus to it. The caller lays
 * the tiles out with `className`.
 *
 * @param {ChoiceGroupProps} props
 */
export function ChoiceGroup({
  label = '',
  options = [],
  selectedIndex = 0,
  onSelect,
  className = '',
}) {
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

  const groupClassName = ['choice-group', className].filter(Boolean).join(' ');
  return (
    <div className={groupClassName} role="radiogroup" aria-label={label} onKeyDown={handleKeyDown}>
      {shownOptions.map(({ id, main, sub, label: optionLabel }, index) => (
        <button
          key={id}
          ref={(node) => {
            choiceRefs.current[index] = node;
          }}
          type="button"
          role="radio"
          aria-checked={index === selectedIndex}
          aria-label={optionLabel}
          tabIndex={index === focusableIndex ? 0 : -1}
          className="ec-choice"
          onClick={() => onSelect?.(index)}
        >
          <span className="ec-choice__main">{main}</span>
          {/* The space separates the two lines in the name of the radio; the column of the tile
              lays it out as nothing. */}
          {sub && (
            <>
              {' '}
              <span className="ec-choice__sub">{sub}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}
