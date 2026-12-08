import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Accueil" screen, at `/`: a placeholder until the home ticket builds it. Its document keeps
 * the title of the site alone, which the uptime monitor looks for.
 */
export function Home() {
  useDocumentTitle();
  return <PlaceholderScreen title={SCREEN_NAMES.home} />;
}
