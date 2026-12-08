import { ROUTE_PATHS } from '../../constants.js';
import { ACTION_SIZES, ACTION_VARIANTS } from '../constants.js';
import { HomeAction } from '../HomeAction/HomeAction.jsx';
import { HERO_TITLE } from './constants.js';
import { HeroBoard } from './HeroBoard/HeroBoard.jsx';
import './HomeHero.css';

/**
 * The top of the home: the "Gratuit et open source" pill, the title of the page, its lead, the
 * main actions and the board of the hero, side by side on a wide screen and one above the other
 * under 720 px, where the lead is the shorter one of "Mobile accueil" and the line on the rules is
 * left out. "Jouer maintenant" opens the local game; "Créer un compte" waits for the accounts of
 * phase 3. It needs a router around it, for its link.
 */
export function HomeHero() {
  return (
    <section className="home-hero">
      <div className="home-hero__text">
        <p className="home-hero__pill">
          <span className="ec-dot ec-dot--online" aria-hidden="true" />
          Gratuit et open source
        </p>
        <h1 className="home-hero__title">{HERO_TITLE}</h1>
        <p className="home-hero__lead home-wide-only">
          Une partie à deux sur le même écran, un ami défié par simple lien, ou l&apos;ordinateur
          réglé à votre niveau. Avec un compte, chaque victoire compte pour votre classement.
        </p>
        <p className="home-hero__lead home-narrow-only">
          Sur le même écran, avec un ami par lien, ou contre l’ordinateur. Avec un compte, chaque
          victoire compte.
        </p>
        <div className="home-hero__actions">
          <HomeAction
            label="Jouer maintenant"
            to={ROUTE_PATHS.localGame}
            variant={ACTION_VARIANTS.primary}
            size={ACTION_SIZES.large}
          />
          <HomeAction
            label="Créer un compte"
            variant={ACTION_VARIANTS.secondary}
            size={ACTION_SIZES.large}
          />
        </div>
        <p className="home-hero__rules home-wide-only">
          Roque, prise en passant, promotion, pat et nulles&nbsp;: toutes les règles officielles.
        </p>
      </div>
      <div className="home-hero__board">
        <HeroBoard />
      </div>
    </section>
  );
}
