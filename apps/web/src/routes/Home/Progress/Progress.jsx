import { useId } from 'react';
import { SIGN_UP_PATH } from '../../constants.js';
import { ACTION_VARIANTS } from '../constants.js';
import { HomeAction } from '../HomeAction/HomeAction.jsx';
import { ProfilePreview } from './ProfilePreview/ProfilePreview.jsx';
import './Progress.css';

/**
 * The section "Suivez votre progression" of the home: what a free account keeps, « Créer un compte
 * gratuit », which opens the sign-up, and a sample profile beside them. Under 720 px, it keeps a
 * shorter text and the button, as "Mobile accueil" draws it. The home shows it to visitors only
 * (#301). It needs a router around it, for its link.
 */
export function Progress() {
  const titleId = useId();

  return (
    <section className="ec-card home-progress" aria-labelledby={titleId}>
      <div className="home-progress__text">
        <h2 id={titleId} className="home-progress__title">
          Suivez votre progression
        </h2>
        <p className="home-progress__lead home-wide-only">
          Un compte gratuit enregistre chaque partie jouée en ligne ou contre l&apos;ordinateur.
        </p>
        <p className="home-progress__lead home-narrow-only">
          Victoires, défaites et nulles, classement Elo, et chaque partie à revoir.
        </p>
        <ul className="home-progress__points home-wide-only">
          <li className="home-progress__point">Victoires, défaites et nulles par cadence</li>
          <li className="home-progress__point">Classement Elo et rang parmi les joueurs</li>
          <li className="home-progress__point">Revoir et partager chaque partie, coup par coup</li>
        </ul>
        <HomeAction
          label="Créer un compte gratuit"
          to={SIGN_UP_PATH}
          variant={ACTION_VARIANTS.secondary}
          className="home-progress__action"
        />
      </div>
      <ProfilePreview />
    </section>
  );
}
