/**
 * The time controls of the quick game, as the Choice component of the design system lists them:
 * the time and the increment, then their name.
 */
export const CADENCES = Object.freeze([
  Object.freeze({ time: '1+0', name: 'Bullet' }),
  Object.freeze({ time: '3+2', name: 'Blitz' }),
  Object.freeze({ time: '10+0', name: 'Rapide' }),
  Object.freeze({ time: '30+0', name: 'Classique' }),
  Object.freeze({ time: '∞', name: 'Sans limite' }),
]);

/** The time control chosen when the home opens: Blitz, as the mockup draws it. */
export const DEFAULT_CADENCE_INDEX = 1;
