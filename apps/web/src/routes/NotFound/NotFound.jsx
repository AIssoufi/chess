import { Link } from 'react-router';
import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { ROUTE_PATHS } from '../constants.js';

/**
 * The screen of a path that no route matches: the copy of the 404 page of the current site, with a
 * link back to the home screen. The mockup draws no such screen, so it stays a placeholder until
 * the designer settles one. It needs a router around it, for its link.
 */
export function NotFound() {
  return (
    <PlaceholderScreen title="Page introuvable">
      <p>
        Cette case n&apos;existe pas sur l&apos;échiquier&nbsp;: l&apos;adresse est peut-être mal
        écrite, ou la page a été déplacée.
      </p>
      <Link to={ROUTE_PATHS.home}>Retour à l&apos;accueil</Link>
    </PlaceholderScreen>
  );
}
