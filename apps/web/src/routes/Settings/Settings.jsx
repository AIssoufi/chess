import { Link } from 'react-router';
import { useToast } from '../../components/Toast/hooks/useToast/useToast.js';
import { Toast } from '../../components/Toast/Toast.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { useSettings } from '../../settings/hooks/useSettings/useSettings.js';
import { updateSettings } from '../../settings/store.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import {
  FORCED_REDUCED_MOTION_HINT,
  SAVED_ON_CHANGE_NOTE,
  SECTION_IDS,
  SECTION_SWITCHES,
  SETTINGS_SECTIONS,
  SETTINGS_TOASTS,
  SWITCH_TEXTS,
} from './constants.js';
import { SettingsNav } from './SettingsNav/SettingsNav.jsx';
import { SettingsSection } from './SettingsSection/SettingsSection.jsx';
import { SwitchRow } from './SwitchRow/SwitchRow.jsx';
import { ThemeChoice } from './ThemeChoice/ThemeChoice.jsx';
import './Settings.css';

/**
 * The « Paramètres » screen, at `/parametres`, open to visitors in phase 2 (deviation #335): the
 * settings that work without an account nor a server, in the sections of the artboard, with the
 * navigation of the sections on a desktop. Each change applies at once, is kept in `localStorage`
 * through the settings module, and shows the toast « Enregistré », or a warning when the browser
 * keeps nothing. The switch « Réduire les animations » stays on, and cannot change, while the
 * device asks for reduced motion, and its hint then says why (deviation #339). Under the note of
 * the sections, a link leads to the privacy policy, which the artboard does not place (deviation
 * #415). It names its document after itself and needs a router around it.
 */
export function Settings() {
  useDocumentTitle(SCREEN_NAMES.settings);
  const { settings, device } = useSettings();
  const { toast, showToast } = useToast();

  /** @param {Partial<import('../../settings/types.js').Settings>} changes */
  const changeSettings = (changes) => {
    const isStored = updateSettings(changes);
    showToast(isStored ? SETTINGS_TOASTS.saved : SETTINGS_TOASTS.notSaved);
  };

  /** @param {string} key The setting of the switch. */
  const renderSwitch = (key) => {
    const isForcedOn = key === 'reducesMotion' && device.reducesMotion;
    return (
      <SwitchRow
        key={key}
        label={SWITCH_TEXTS[key].label}
        hint={isForcedOn ? FORCED_REDUCED_MOTION_HINT : SWITCH_TEXTS[key].hint}
        isChecked={settings[key] || isForcedOn}
        isDisabled={isForcedOn}
        onChange={(isChecked) => changeSettings({ [key]: isChecked })}
      />
    );
  };

  return (
    <main className="settings">
      <h1 className="settings__title">{SCREEN_NAMES.settings}</h1>
      <div className="settings__layout">
        <SettingsNav sections={SETTINGS_SECTIONS} />
        <div className="settings__sections">
          {SETTINGS_SECTIONS.map(({ id, title }) => (
            <SettingsSection key={id} id={id} title={title}>
              {id === SECTION_IDS.appearance && (
                <ThemeChoice
                  value={settings.theme}
                  onChange={(theme) => changeSettings({ theme })}
                />
              )}
              {SECTION_SWITCHES[id].map(renderSwitch)}
            </SettingsSection>
          ))}
          <p className="settings__note">{SAVED_ON_CHANGE_NOTE}</p>
          <p className="settings__note">
            <Link className="settings__privacy-link" to={ROUTE_PATHS.privacy}>
              {SCREEN_NAMES.privacy}
            </Link>
          </p>
        </div>
      </div>
      <Toast toast={toast} />
    </main>
  );
}
