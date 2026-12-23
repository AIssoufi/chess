import { useId } from 'react';
import { SIGN_UP_PATH } from '../../constants.js';
import { ACTION_VARIANTS } from '../constants.js';
import { HomeAction } from '../HomeAction/HomeAction.jsx';
import './SignUpInvite.css';

/**
 * The section of the home that invites a visitor to create an account: what an account gives
 * today, a pseudo of one's own, and « Créer un compte gratuit », which opens the sign-up. It stands
 * where the mockup draws « Suivez votre progression », which comes back with the history and the
 * ratings that it promises (#492). The home shows it to visitors only (#301). It needs a router
 * around it, for its link.
 */
export function SignUpInvite() {
  const titleId = useId();

  return (
    <section className="ec-card home-sign-up" aria-labelledby={titleId}>
      <div className="home-sign-up__texts">
        <h2 id={titleId} className="home-sign-up__title">
          Choisissez votre pseudo
        </h2>
        <p className="home-sign-up__lead">Un compte gratuit vous réserve un pseudo.</p>
      </div>
      <HomeAction
        label="Créer un compte gratuit"
        to={SIGN_UP_PATH}
        variant={ACTION_VARIANTS.secondary}
        className="home-sign-up__action"
      />
    </section>
  );
}
