import { ChoiceGroup } from '../../../components/ChoiceGroup/ChoiceGroup.jsx';
import { toPieceGlyph } from '../../../utils/pieces.js';
import { COLOR_CHOICES } from '../constants.js';
import { COLOR_FIELD_TEXTS, RANDOM_COLOR_GLYPH } from './constants.js';
import { getColorChoiceIndex, getKingClassName } from './utils.js';
import './ColorField.css';

/** The glyph of a king, in its text presentation. */
const KING_GLYPH = toPieceGlyph('king');

/**
 * The tiles of the colors: a king of each side, or a brass question mark for chance, over the
 * name of the choice. The sign is hidden from screen readers, which read the name alone.
 */
const COLOR_OPTIONS = COLOR_CHOICES.map(({ id, label }) => {
  const kingClassName = getKingClassName(id);
  const sign =
    kingClassName === '' ? (
      <span className="color-field__random" aria-hidden="true">
        {RANDOM_COLOR_GLYPH}
      </span>
    ) : (
      <span className={kingClassName} aria-hidden="true">
        {KING_GLYPH}
      </span>
    );
  return { id, main: sign, sub: label };
});

/**
 * @typedef {object} ColorFieldProps
 * @property {string} [choice] The id of the chosen color, `'white'`, `'random'` or `'black'`;
 *   chance for any other value.
 * @property {(choice: string) => void} [onChoiceChange] Called with the id of the color that a
 *   click or a key chooses.
 */

/**
 * The choice of the side of the player against the computer, after the "Ordinateur" artboard:
 * white, chance or black, the chosen tile ringed in brass rather than filled. It is controlled:
 * the caller keeps the choice.
 *
 * @param {ColorFieldProps} props
 */
export function ColorField({ choice, onChoiceChange }) {
  return (
    <fieldset className="color-field">
      <legend className="color-field__legend">{COLOR_FIELD_TEXTS.legend}</legend>
      <ChoiceGroup
        className="color-field__choices"
        label={COLOR_FIELD_TEXTS.group}
        options={COLOR_OPTIONS}
        selectedIndex={getColorChoiceIndex(choice)}
        onSelect={(index) => onChoiceChange?.(COLOR_CHOICES[index].id)}
      />
    </fieldset>
  );
}
