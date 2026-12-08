import { ACTION_SIZES, ACTION_VARIANTS } from '../constants.js';

/**
 * @typedef {object} ActionClassNameParams
 * @property {unknown} [variant] One of `ACTION_VARIANTS`; any other value gives the secondary
 *   button.
 * @property {unknown} [size] One of `ACTION_SIZES`; any other value gives the default height.
 * @property {unknown} [className] Classes of the caller, added after those of the design system.
 */

/**
 * Builds the classes of a home action from the button classes of the design system.
 *
 * @param {ActionClassNameParams | null} [params]
 * @returns {string} The classes, such as `'ec-btn ec-btn--primary ec-btn--lg'`.
 * @example
 * getActionClassName({ variant: 'primary', size: 'large' }); // 'ec-btn ec-btn--primary ec-btn--lg'
 * getActionClassName(); // 'ec-btn ec-btn--secondary'
 */
export function getActionClassName(params) {
  const { variant, size, className } = params ?? {};
  const isKnownVariant = Object.values(ACTION_VARIANTS).includes(variant);
  const shownVariant = isKnownVariant ? variant : ACTION_VARIANTS.secondary;
  const classNames = ['ec-btn', `ec-btn--${shownVariant}`];

  if (size === ACTION_SIZES.large) classNames.push('ec-btn--lg');

  const hasExtraClassName = typeof className === 'string' && className.trim() !== '';
  if (hasExtraClassName) classNames.push(className.trim());

  return classNames.join(' ');
}

/**
 * Tells whether a home action leads somewhere: a path of the app, as `ROUTE_PATHS` gives them.
 *
 * @param {unknown} to The path of the action, missing for an action that waits for its phase.
 * @returns {boolean} Whether it is a path that starts with `/`.
 */
export function isRoutePath(to) {
  return typeof to === 'string' && to.startsWith('/');
}
