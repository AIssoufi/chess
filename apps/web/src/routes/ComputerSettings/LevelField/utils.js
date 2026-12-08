import { COMPUTER_LEVELS } from '../../../game/levels/constants.js';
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
