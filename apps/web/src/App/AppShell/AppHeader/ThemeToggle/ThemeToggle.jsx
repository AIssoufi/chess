import { THEMES } from '../../../../design-system/theme/constants.js';
import { getOtherTheme } from '../../../../design-system/theme/utils.js';
import { useSettings } from '../../../../settings/hooks/useSettings/useSettings.js';
import { updateSettings } from '../../../../settings/store.js';
import { getShownTheme } from '../../../../settings/utils.js';
import { THEME_TOGGLE_LABELS } from './constants.js';
import { MoonIcon } from './MoonIcon/MoonIcon.jsx';
import { SunIcon } from './SunIcon/SunIcon.jsx';

/**
 * The theme control of the header: an icon button that switches between the dark and the light
 * theme shown, and keeps the choice for the next visits through the settings, so that it stays in
 * step with the « Thème » of the settings screen. It shows the moon in the dark theme and the sun
 * in the light one, and its label says what a press does, as the « En-tête » artboard draws it.
 */
export function ThemeToggle() {
  const state = useSettings();
  const theme = getShownTheme(state);
  const isDark = theme === THEMES.dark;

  const switchTheme = () => updateSettings({ theme: getOtherTheme(theme) });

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
