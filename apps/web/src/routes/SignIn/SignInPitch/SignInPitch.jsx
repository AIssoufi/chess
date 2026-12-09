import { useId } from 'react';
import { StrokeIcon } from '../../../components/StrokeIcon/StrokeIcon.jsx';
import { SIGN_IN_PERKS, SIGN_IN_TEXTS } from '../constants.js';
import './SignInPitch.css';

/**
 * The left half of the "Connexion" artboard: the heading of the screen, « Chaque partie compte. »,
 * its lead, then the four advantages of an account, each with its icon in a brass tile. Under
 * 720 px, the list leaves the screen, as "Mobile connexion" draws it, and the heading and the lead
 * stay above the card.
 */
export function SignInPitch() {
  const headingId = useId();
  return (
    <section className="sign-in-pitch" aria-labelledby={headingId}>
      <h1 id={headingId} className="sign-in-pitch__title">
        {SIGN_IN_TEXTS.heading}
      </h1>
      <p className="sign-in-pitch__lead">{SIGN_IN_TEXTS.lead}</p>
      <ul className="sign-in-pitch__perks" aria-label={SIGN_IN_TEXTS.perksLabel}>
        {SIGN_IN_PERKS.map(({ title, text, iconPath }) => (
          <li key={title} className="sign-in-pitch__perk">
            <span className="sign-in-pitch__icon" aria-hidden="true">
              <StrokeIcon path={iconPath} />
            </span>
            <span className="sign-in-pitch__perk-text">
              <span className="sign-in-pitch__perk-title">{title}</span>
              <span className="sign-in-pitch__perk-detail">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
