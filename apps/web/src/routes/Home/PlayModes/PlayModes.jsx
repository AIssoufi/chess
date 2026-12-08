import { useId } from 'react';
import { PLAY_MODES } from './constants.js';
import { ModeCard } from './ModeCard/ModeCard.jsx';
import './PlayModes.css';

/**
 * The section "Choisissez votre façon de jouer" of the home: its heading, a lead on a wide screen,
 * and one card per way to play, side by side as long as each keeps the width of a column, one
 * above the other below. Until online play, it shows the two modes that work without a server,
 * and its lead counts them, as the designer decided in #301. It needs a router around it, for the
 * links of the cards.
 */
export function PlayModes() {
  const titleId = useId();

  return (
    <section className="home-modes" aria-labelledby={titleId}>
      <div className="home-modes__intro">
        <h2 id={titleId} className="home-modes__title">
          Choisissez votre façon de jouer
        </h2>
        <p className="home-modes__lead home-wide-only">
          Deux modes, une seule interface. Aucun compte n&apos;est nécessaire.
        </p>
      </div>
      <div className="home-modes__list">
        {PLAY_MODES.map(({ id, ...mode }) => (
          <ModeCard key={id} {...mode} />
        ))}
      </div>
    </section>
  );
}
