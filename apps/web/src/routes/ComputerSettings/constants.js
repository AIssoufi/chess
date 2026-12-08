/** The texts of the settings of a game against the computer, after the "Ordinateur" artboard. */
export const COMPUTER_SETTINGS_TEXTS = Object.freeze({
  backHome: 'Retour à l’accueil',
  heading: 'Contre l’ordinateur',
  start: 'Commencer la partie',
  /** The label of the button on a phone, after "Mobile ordinateur". */
  startShort: 'Commencer · niveau {level}',
});

/** The choice of the color that leaves it to chance. */
export const RANDOM_COLOR_CHOICE = 'random';

/**
 * The colors a player may take against the computer, in the order of the artboard: the id of each
 * choice, white, chance or black, and its label.
 */
export const COLOR_CHOICES = Object.freeze([
  Object.freeze({ id: 'white', label: 'Blancs' }),
  Object.freeze({ id: RANDOM_COLOR_CHOICE, label: 'Au hasard' }),
  Object.freeze({ id: 'black', label: 'Noirs' }),
]);

/** The choice of the color before the player makes one, the one of the artboard. */
export const DEFAULT_COLOR_CHOICE = RANDOM_COLOR_CHOICE;

/** The chance that a color left to chance is white. */
export const WHITE_CHANCE = 0.5;
