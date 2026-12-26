import { GameScreen } from '../../components/GameScreen/GameScreen.jsx';
import { useLocalGame } from '../../game/sources/local/useLocalGame.js';
import { GAME_MODES } from '../../history/constants.js';
import { useGameKeeping } from '../../history/hooks/useGameKeeping/useGameKeeping.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';

/**
 * The "Partie locale" screen, at `/partie/locale`: a game for two players on one screen, the game
 * screen played through the local game source, which keeps the game in progress over a reload. A
 * game that ends goes to the account of a signed-in player. It names its document after itself, and
 * needs a `QueryClientProvider` around it, as `App` gives.
 */
export function LocalGame() {
  useDocumentTitle(SCREEN_NAMES.localGame);
  const source = useLocalGame();
  useGameKeeping({ id: source.id, mode: GAME_MODES.local, view: source.view });
  return <GameScreen source={source} />;
}
