import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Partie contre l'ordinateur" screen, at `/partie/ordinateur`: a placeholder until its ticket
 * builds it. It names its document after itself.
 */
export function ComputerGame() {
  useDocumentTitle(SCREEN_NAMES.computerGame);
  return <PlaceholderScreen title={SCREEN_NAMES.computerGame} />;
}
