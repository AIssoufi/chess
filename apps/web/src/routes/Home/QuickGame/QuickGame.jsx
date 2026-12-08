import { useId, useState } from 'react';
import { ACTION_SIZES, ACTION_VARIANTS } from '../constants.js';
import { HomeAction } from '../HomeAction/HomeAction.jsx';
import { CadencePicker } from './CadencePicker/CadencePicker.jsx';
import { CADENCES, DEFAULT_CADENCE_INDEX } from './constants.js';
import './QuickGame.css';

/**
 * The section "Partie rapide en ligne" of the home: the time controls, Blitz chosen first, and
 * "Trouver un adversaire", which waits for the lobby of phase 4. The choice of a time control is
 * made in place, as "Carte des actions" says, and kept here until the lobby takes it. Under
 * 720 px, it leaves out its lead and puts its button across the width.
 */
export function QuickGame() {
  const titleId = useId();
  const [cadenceIndex, setCadenceIndex] = useState(DEFAULT_CADENCE_INDEX);

  return (
    <section className="home-quick" aria-labelledby={titleId}>
      <div className="home-quick__intro">
        <h2 id={titleId} className="home-quick__title">
          Partie rapide en ligne
        </h2>
        <p className="home-quick__lead home-wide-only">
          Choisissez une cadence, on vous trouve un adversaire de votre niveau.
        </p>
      </div>
      <CadencePicker
        label="Cadence"
        options={CADENCES}
        selectedIndex={cadenceIndex}
        onSelect={setCadenceIndex}
      />
      <HomeAction
        label="Trouver un adversaire"
        variant={ACTION_VARIANTS.primary}
        size={ACTION_SIZES.large}
        className="home-quick__action"
      />
    </section>
  );
}
