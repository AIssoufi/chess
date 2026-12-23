import { useId, useState } from 'react';
import { isComputerGameInProgress } from '../../../game/sources/computer/restore.js';
import { PLAY_MODES } from './constants.js';
import { ModeCard } from './ModeCard/ModeCard.jsx';
import { resumeComputerGame } from './utils.js';
import './PlayModes.css';

/**
 * The section "Choisissez votre façon de jouer" of the home: its heading, a lead on a wide screen,
 * and one card per way to play, side by side as long as each keeps the width of a column, one
 * above the other below. Until online play, it shows the two modes that work without a server,
 * and its lead counts them, as the designer decided in #301. « Défier l'ordinateur » opens the game that the browser
 * keeps in progress, if any, rather than the settings of a new one. It needs a router around it, for the
 * links of the cards.
 */
export function PlayModes() {
  const titleId = useId();
  const [hasComputerGame] = useState(isComputerGameInProgress);
  const modes = hasComputerGame ? PLAY_MODES.map(resumeComputerGame) : PLAY_MODES;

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
        {modes.map(({ id, ...mode }) => (
          <ModeCard key={id} {...mode} />
        ))}
      </div>
    </section>
  );
}
