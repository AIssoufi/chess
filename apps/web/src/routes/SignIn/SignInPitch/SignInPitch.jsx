import { useId } from 'react';
import { SIGN_IN_TEXTS } from '../constants.js';
import './SignInPitch.css';

/**
 * The left half of the "Connexion" artboard: the heading of the screen, « Votre pseudo vous
 * attend. », and its lead, which stay above the card under 720 px, as "Mobile connexion" draws
 * them. The list of the advantages of an account waits for the functions that it promises (#516).
 */
export function SignInPitch() {
  const headingId = useId();
  return (
    <section className="sign-in-pitch" aria-labelledby={headingId}>
      <h1 id={headingId} className="sign-in-pitch__title">
        {SIGN_IN_TEXTS.heading}
      </h1>
      <p className="sign-in-pitch__lead">{SIGN_IN_TEXTS.lead}</p>
    </section>
  );
}
