import { NBSP } from '../labels/constants.js';

/**
 * @typedef {object} ComputerLevel
 * @property {number} level The number of the level, from 1 to 8.
 * @property {string} name What the level is called, such as `Joueur de club`.
 * @property {number | null} elo The rating it plays at, roughly, or `null` while it is not
 *   measured.
 * @property {string} description How it plays, in one or two sentences.
 */

/**
 * The 8 levels of the computer, with the names, the ratings and the descriptions of the
 * "Ordinateur" artboard, in French. The strength of the engine at each one is in
 * `src/engine/levels.js`. Levels 1 to 4 show the rating that games between the levels measured
 * (#355), with `pnpm --filter @chess/web engine-strength`, rounded to the hundred, in place of the
 * artboard's 400 to 1,300; levels 5 to 8 play at the `UCI_Elo` of their rating.
 *
 * @type {readonly Readonly<ComputerLevel>[]}
 */
export const COMPUTER_LEVELS = Object.freeze(
  [
    {
      name: 'Débutant',
      elo: 500,
      description:
        'Joue presque au hasard et laisse ses pièces en prise. Parfait pour apprendre les déplacements.',
    },
    {
      name: 'Novice',
      elo: 800,
      description: 'Connaît les règles, rate souvent les menaces simples.',
    },
    { name: 'Amateur', elo: 1000, description: 'Prend ce qu’on lui laisse, défend mal son roi.' },
    {
      name: 'Joueur de club',
      elo: 1300,
      description:
        'Développe ses pièces, voit les tactiques à deux coups et punit les pièces non protégées.',
    },
    {
      name: 'Confirmé',
      elo: 1600,
      description: 'Solide en ouverture, calcule les combinaisons courtes.',
    },
    {
      name: 'Expert',
      elo: 1900,
      description: 'Rarement pris en défaut tactique, joue des finales propres.',
    },
    { name: 'Maître', elo: 2200, description: 'Plan à long terme, très peu d’erreurs.' },
    { name: 'Grand maître', elo: 2500, description: 'La force maximale du moteur. Bonne chance.' },
  ].map((level, index) => Object.freeze({ level: index + 1, ...level }))
);

/** The level chosen when a player has chosen none, the one of the "Ordinateur" artboard. */
export const DEFAULT_COMPUTER_LEVEL = 4;

/** How a level is written after the name of the computer, such as `niveau 4`, in French. */
export const LEVEL_TEXT = 'niveau {level}';

/** How the rating of a level reads, such as `environ 1 300 Elo`, in French. */
export const ELO_TEXT = `environ {elo}${NBSP}Elo`;

/** The language whose way to group the digits of a rating the texts take. */
export const NUMBER_LOCALE = 'fr-FR';
