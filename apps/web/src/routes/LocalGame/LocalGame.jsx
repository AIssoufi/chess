import { GameScreen } from '../../components/GameScreen/GameScreen.jsx';
import { useLocalGame } from '../../game/sources/local/useLocalGame.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Partie locale" screen, at `/partie/locale`: a game for two players on one screen, the game
 * screen played through the local game source, which keeps the game in progress over a reload. It
 * names its document after itself.
 */
export function LocalGame() {
  useDocumentTitle(SCREEN_NAMES.localGame);
  const source = useLocalGame();
  return <GameScreen source={source} />;
}
