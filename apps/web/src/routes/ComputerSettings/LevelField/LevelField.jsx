import { ChoiceGroup } from '../../../components/ChoiceGroup/ChoiceGroup.jsx';
import { COMPUTER_LEVELS, DEFAULT_COMPUTER_LEVEL } from '../../../game/levels/constants.js';
import { getComputerLevel } from '../../../game/levels/utils.js';
import { LEVEL_FIELD_TEXTS } from './constants.js';
import { buildLevelOptions, describeLevel } from './utils.js';
import './LevelField.css';

/** The tiles of the levels, which never change. */
const LEVEL_OPTIONS = buildLevelOptions();

/** The easiest and the strongest level, which the ends of the scale name. */
const EASIEST_LEVEL = COMPUTER_LEVELS[0];
const STRONGEST_LEVEL = COMPUTER_LEVELS.at(-1);

/**
 * @typedef {object} LevelFieldProps
 * @property {number} [level] The chosen level, from 1 to 8; the default level, 4, for a value
 *   that is not one.
 * @property {(level: number) => void} [onLevelChange] Called with the level that a click or a key
 *   chooses.
 */

/**
 * The choice of the level of the computer, after the "Ordinateur" artboard: the legend names the
 * chosen level and its rating, measured for levels 1 to 4 (#355), the 8 tiles go from Débutant to
 * Grand maître, 4 by row on a phone, and the description of the level follows them. It is
 * controlled: the caller keeps the level.
 *
 * @param {LevelFieldProps} props
 */
export function LevelField({ level = DEFAULT_COMPUTER_LEVEL, onLevelChange }) {
  const shownLevel = getComputerLevel(level) ?? getComputerLevel(DEFAULT_COMPUTER_LEVEL);
  return (
    <fieldset className="level-field">
      <legend className="level-field__legend">
        <span className="level-field__name">{LEVEL_FIELD_TEXTS.legend}</span>{' '}
        <span className="level-field__detail">
          <span className="level-field__separator">· </span>
          {describeLevel(shownLevel)}
        </span>
      </legend>
      <ChoiceGroup
        className="level-field__choices"
        label={LEVEL_FIELD_TEXTS.group}
        options={LEVEL_OPTIONS}
        selectedIndex={shownLevel.level - 1}
        onSelect={(index) => onLevelChange?.(index + 1)}
      />
      <p className="level-field__scale" aria-hidden="true">
        <span>{EASIEST_LEVEL.name}</span>
        <span>{STRONGEST_LEVEL.name}</span>
      </p>
      <p className="level-field__description">{shownLevel.description}</p>
    </fieldset>
  );
}
