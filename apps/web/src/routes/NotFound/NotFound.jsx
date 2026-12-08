import { Link } from 'react-router';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import { NOT_FOUND_TEXTS } from './constants.js';
import { LostKnight } from './LostKnight/LostKnight.jsx';
import './NotFound.css';

/**
 * The screen of a path that no route matches, after the « Erreur » artboard without its « Autres
 * cas prévus » (decision of #278): the lost knight, the « Erreur 404 » label, the heading, the
 * sentence, then two buttons, back to the home screen and to a new game on one screen. Under
 * 720 px, it takes the layout of the « Hors ligne » mobile artboard, the buttons stacked across
 * the whole width. It names its document « Page introuvable » (#298), and needs a router around
 * it, for its links.
 */
export function NotFound() {
  useDocumentTitle(SCREEN_NAMES.notFound);
  return (
    <main className="not-found">
      <LostKnight />
      <div className="not-found__message">
        <p className="not-found__code">{NOT_FOUND_TEXTS.code}</p>
        <h1 className="not-found__title">{NOT_FOUND_TEXTS.heading}</h1>
        <p className="not-found__text">{NOT_FOUND_TEXTS.explanation}</p>
      </div>
      <div className="not-found__actions">
        <Link className="ec-btn ec-btn--primary ec-btn--lg" to={ROUTE_PATHS.home}>
          {NOT_FOUND_TEXTS.backHome}
        </Link>
        <Link className="ec-btn ec-btn--secondary ec-btn--lg" to={ROUTE_PATHS.localGame}>
          {NOT_FOUND_TEXTS.newGame}
        </Link>
      </div>
    </main>
  );
}
