import { ROUTE_PATHS, SIGN_UP_PATH } from '../../constants.js';
import { ACTION_SIZES, ACTION_VARIANTS } from '../constants.js';
import { HomeAction } from '../HomeAction/HomeAction.jsx';
import { HERO_TITLE } from './constants.js';
import { HeroBoard } from './HeroBoard/HeroBoard.jsx';
import './HomeHero.css';

/**
 * The top of the home: the "Gratuit et sans publicité" pill, the title of the page, its lead, the
 * main action and the board of the hero, side by side on a wide screen and one above the other
 * under 720 px, where the line on the rules is left out. "Jouer maintenant" opens the local game,
 * and « Créer un compte », for a visitor only (#301), the sign-up. Until online play, the title
 * and the lead speak only of the ways to play that exist (#301). It needs a router around it, for
 * its links.
 *
 * @param {object} props
 * @param {boolean} [props.showsSignUp] Whether « Créer un compte » shows, for a visitor; hidden by
 *   default.
 */
export function HomeHero({ showsSignUp = false }) {
  return (
    <section className="home-hero">
      <div className="home-hero__text">
        <p className="home-hero__pill">
          <span className="ec-dot ec-dot--online" aria-hidden="true" />
          Gratuit et sans publicité
        </p>
        <h1 className="home-hero__title">{HERO_TITLE}</h1>
        <p className="home-hero__lead">
          Une partie à deux sur le même écran, ou l&apos;ordinateur réglé à votre niveau.
        </p>
        <div className="home-hero__actions">
          <HomeAction
            label="Jouer maintenant"
            to={ROUTE_PATHS.localGame}
            variant={ACTION_VARIANTS.primary}
            size={ACTION_SIZES.large}
          />
          {showsSignUp && (
            <HomeAction
              label="Créer un compte"
              to={SIGN_UP_PATH}
              variant={ACTION_VARIANTS.secondary}
              size={ACTION_SIZES.large}
            />
          )}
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
