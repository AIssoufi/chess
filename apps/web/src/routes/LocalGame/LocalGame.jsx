import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Partie locale" screen, at `/partie/locale`, a game for two players on one screen: a
 * placeholder until its ticket builds it. It names its document after itself.
 */
export function LocalGame() {
  useDocumentTitle(SCREEN_NAMES.localGame);
  return <PlaceholderScreen title={SCREEN_NAMES.localGame} />;
}
