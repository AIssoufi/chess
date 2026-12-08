/** The two themes of the design system, the values of `data-theme` on `<html>`. */
export const THEMES = Object.freeze({ dark: 'dark', light: 'light' });

/**
 * The theme of a device that states no preference, and the one that the custom properties of the
 * root element hold before any `data-theme` is set.
 */
export const DEFAULT_THEME = THEMES.dark;

/** The attribute of `<html>` that picks the theme, which the blocks of `tokens.css` match. */
export const THEME_ATTRIBUTE = 'data-theme';

/** The `localStorage` key of the theme that the player chose, as the design system names it. */
export const THEME_STORAGE_KEY = 'ec-theme';

/** The media query that matches a device set to a light appearance. */
export const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';
