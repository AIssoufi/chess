import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { HomeHero } from './HomeHero/HomeHero.jsx';
import { PlayModes } from './PlayModes/PlayModes.jsx';
import { Progress } from './Progress/Progress.jsx';
import { QuickGame } from './QuickGame/QuickGame.jsx';
import './Home.css';

/**
 * The "Accueil" screen, at `/`, after the "Accueil" and "Mobile accueil" artboards: the hero with
 * its board, the three ways to play, the quick game and the progress, each under the other. Its
 * actions lead where "Carte des actions" says: the local game and the settings against the
 * computer; those that need an account or the server stay disabled until phases 3 and 4. Its
 * document keeps the title of the site alone, which the uptime monitor looks for. It needs a router
 * around it, for its links.
 */
export function Home() {
  useDocumentTitle();
  return (
    <main className="home">
      <HomeHero />
      <PlayModes />
      <QuickGame />
      <Progress />
    </main>
  );
}
