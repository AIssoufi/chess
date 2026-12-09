import { useId } from 'react';
import './SettingsSection.css';

/**
 * @typedef {object} SettingsSectionProps
 * @property {string} [id] The id of the section, which the links of the navigation target.
 * @property {string} [title] Its heading, which also names the section.
 * @property {import('react').ReactNode} [children] Its settings, one row each.
 */

/**
 * A section of the settings screen: on a desktop, a card headed by its title, as the
 * « Paramètres » artboard draws it; under 720 px, the title in small capitals above a card of its
 * settings, as « Mobile paramètres » draws it. Without props, it renders an empty section.
 *
 * @param {SettingsSectionProps} props
 */
export function SettingsSection({ id, title = '', children = null }) {
  const headingId = useId();
  return (
    <section id={id} className="settings-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="settings-section__title">
        {title}
      </h2>
      <div className="settings-section__body">{children}</div>
    </section>
  );
}
