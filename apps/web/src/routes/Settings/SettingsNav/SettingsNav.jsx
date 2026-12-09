import { useLocation } from 'react-router';
import { SECTIONS_NAV_LABEL } from '../constants.js';
import { getCurrentSectionId } from '../utils.js';
import './SettingsNav.css';

/**
 * @typedef {object} SettingsNavProps
 * @property {readonly import('../constants.js').SettingsSectionEntry[]} [sections] The sections
 *   of the screen, in order; an empty navigation without them.
 */

/**
 * The navigation of the sections of the settings screen, on a desktop: one link per section, which
 * scrolls to it, the section of the address, or else the first one, marked as current, as the
 * « Paramètres » artboard draws it. Under 720 px, the mobile artboard leaves it out. It needs a
 * router around it.
 *
 * @param {SettingsNavProps} props
 */
export function SettingsNav({ sections = [] }) {
  const { hash } = useLocation();
  const currentId = getCurrentSectionId({ hash, sectionIds: sections.map(({ id }) => id) });
  return (
    <nav className="settings-nav" aria-label={SECTIONS_NAV_LABEL}>
      {sections.map(({ id, title }) => (
        <a
          key={id}
          className="settings-nav__link"
          href={`#${id}`}
          aria-current={id === currentId ? 'true' : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
