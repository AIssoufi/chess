import { PlaceholderScreen } from '../../components/PlaceholderScreen/PlaceholderScreen.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Réglages contre l'ordinateur" screen, at `/ordinateur`, where a player picks the level and
 * the color before a game against the computer: a placeholder until its ticket builds it. It
 * names its document after itself.
 */
export function ComputerSettings() {
  useDocumentTitle(SCREEN_NAMES.computerSettings);
  return <PlaceholderScreen title={SCREEN_NAMES.computerSettings} />;
}
