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

/**
 * The color that the browser gives its interface around the page in each theme: the `ground`
 * token of design-system/tokens.json, the background of every screen. The `theme-color` of
 * index.html and the web app manifest give the same colors.
 */
export const THEME_COLORS = Object.freeze({
  [THEMES.dark]: '#0d0f0e',
  [THEMES.light]: '#f5f1e8',
});

/** The `theme-color` elements of the page, one per appearance of the device in index.html. */
export const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]';

/** The attribute of a `theme-color` element that holds its color. */
export const THEME_COLOR_ATTRIBUTE = 'content';
