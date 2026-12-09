import { COMPUTER_LEVELS } from '../../../game/levels/constants.js';
import { formatElo } from '../../../game/levels/utils.js';
import { fillText } from '../../../game/labels/utils.js';
import { LEVEL_FIELD_TEXTS } from './constants.js';

/**
 * Builds the options of the group of levels: each tile shows the number of its level, and screen
 * readers call it by its number and its name.
 *
 * @returns {import('../../../components/ChoiceGroup/ChoiceGroup.jsx').ChoiceOption[]} One option
 *   per level, from 1 to 8.
 * @example
 * buildLevelOptions()[3]; // { id: '4', main: '4', label: 'Niveau 4, Joueur de club' }
 */
export function buildLevelOptions() {
  return COMPUTER_LEVELS.map(({ level, name }) => ({
    id: String(level),
    main: String(level),
    label: fillText({ text: LEVEL_FIELD_TEXTS.option, values: { level: String(level), name } }),
  }));
}

/**
 * Names a level after the legend of the choice: its name, then its rating when it is measured.
 *
 * @param {{ name?: string, elo?: number | null } | null} [level] The level.
 * @returns {string} Its name, such as `Joueur de club`, or its name and its rating, such as
 *   `Confirmé, environ 1 600 Elo`; an empty string without a level.
 * @example
 * describeLevel({ name: 'Expert', elo: 1900 }); // 'Expert, environ 1 900 Elo'
 */
export function describeLevel(level) {
  const name = level?.name ?? '';
  const hasRating = Number.isFinite(level?.elo);
  if (!hasRating) return name;
  return `${name}${LEVEL_FIELD_TEXTS.ratingSeparator}${formatElo(level.elo)}`;
}
