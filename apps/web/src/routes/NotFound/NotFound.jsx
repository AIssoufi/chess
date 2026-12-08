import { Link } from 'react-router';
import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import './NotFound.css';

/**
 * The screen of a path that no route matches: the copy of the 404 page of the current site, as a
 * lead, with a link back to the home screen, as a primary button. The mockup draws no such
 * screen, so it stays a placeholder until the designer settles one. It names its document after
 * itself, and needs a router around it, for its link.
 */
export function NotFound() {
  useDocumentTitle(SCREEN_NAMES.notFound);
  return (
    <PlaceholderScreen title={SCREEN_NAMES.notFound}>
      <p className="not-found__text">
        Cette case n&apos;existe pas sur l&apos;échiquier&nbsp;: l&apos;adresse est peut-être mal
        écrite, ou la page a été déplacée.
      </p>
      <Link className="ec-btn ec-btn--primary" to={ROUTE_PATHS.home}>
        Retour à l&apos;accueil
      </Link>
    </PlaceholderScreen>
  );
}
