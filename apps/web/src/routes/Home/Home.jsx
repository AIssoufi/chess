import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { HomeFooter } from './HomeFooter/HomeFooter.jsx';
import { HomeHero } from './HomeHero/HomeHero.jsx';
import { PlayModes } from './PlayModes/PlayModes.jsx';
import './Home.css';

/**
 * The "Accueil" screen, at `/`, after the "Accueil" and "Mobile accueil" artboards: the hero with
 * its board, then the ways to play, one under the other. Until the accounts of phase 3 and the
 * online play of phase 4, it shows only what works without a server, as the designer decided in
 * #301: its actions lead where "Carte des actions" says, to the local game and to the settings
 * against the computer. Under its main landmark, the footer that only the home has, with the links
 * to the privacy policy and to the code of the site (deviation #415). Its document keeps the title
 * of the site alone, which the uptime monitor looks for. It needs a router around it, for its
 * links.
 */
export function Home() {
  useDocumentTitle();
  return (
    <>
      <main className="home">
        <HomeHero />
        <PlayModes />
      </main>
      <HomeFooter />
    </>
  );
}
