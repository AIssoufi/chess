import { useState } from 'react';
import { THEMES } from '../../../../design-system/theme/constants.js';
import { chooseTheme } from '../../../../design-system/theme/theme.js';
import { getOtherTheme, readShownTheme } from '../../../../design-system/theme/utils.js';
import { THEME_TOGGLE_LABELS } from './constants.js';
import { MoonIcon } from './MoonIcon/MoonIcon.jsx';
import { SunIcon } from './SunIcon/SunIcon.jsx';

/**
 * The theme control of the header: an icon button that switches between the dark and the light
 * theme, and keeps the choice for the next visits through `chooseTheme`. It shows the moon in the
 * dark theme and the sun in the light one, and its label says what a press does, as the
 * « En-tête » artboard draws it. It starts from the theme that the page shows.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState(readShownTheme);
  const isDark = theme === THEMES.dark;

  const switchTheme = () => setTheme(chooseTheme(getOtherTheme(theme)));

  return (
    <button
      type="button"
      className="ec-icon-btn"
      aria-label={THEME_TOGGLE_LABELS[theme]}
      onClick={switchTheme}
    >
      {isDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
