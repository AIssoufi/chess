# Écarts de CHESS-212

Ticket : #212

## CHESS-212-E1 · Firefox sous macOS — le résultat le plus long décale la page à 320 px, et les pions capturés débordent à 640x320

- Date : 2026-12-08 03:06
- Bloquant : non
- Constat : hors ticket. En local sur macOS, le nouveau projet `firefox` fait échouer 3 tests qui passent dans la CI sous Linux et dans tous les autres projets. Ils viennent des polices système (`sans-serif` et les symboles d'échecs ne sont pas auto-hébergés), que Firefox sous macOS met en page autrement. 1) `e2e/game-result.spec.js`, « keeps the longest result clear of the name and the captures » à 320x568 : le nom « Noirs » a une ligne de 25 px dans Firefox sous macOS (28 px dans Chromium et WebKit), ses marges ne contiennent plus les quatre lignes du résultat le plus long (règle des cinquante coups, 67,2 px), et le panneau des noirs grandit de 2,4 px : tout ce qui est en dessous bouge en fin de partie. 2) `e2e/landscape.spec.js`, « shows 15 captured pieces on each side without a sideways scroll » à 640x320, les deux tests : Firefox sous macOS prend une autre police pour ♙, dont le glyphe mesure 19,65 px (14,19 px dans Chromium) dans une piste de 19,5 px ; les pions capturés se touchent presque.
- Choix provisoire : ces 3 tests sont marqués `test.fixme` pour Firefox sous macOS seulement (prédicat `isFirefoxOnMacOS` de `e2e/helpers/platform/utils.js`), avec l'identifiant de cet écart dans leur raison ; ils tournent partout ailleurs, CI comprise. Aucun changement de CSS dans ce ticket.
- Question : ouvrir un ticket de suite pour corriger la page dans Firefox sous macOS (par exemple une hauteur de ligne explicite pour le nom des joueurs, et une police explicite ou des pistes plus larges pour les pièces capturées), puis retirer ces `test.fixme` ? Ou accepter ces écarts de moins de 3 px comme propres à cette plateforme ?
- Réponse : Accepter ces écarts pour la page actuelle, sans ticket de suite : la phase 2 la remplace, et les trois `test.fixme` partent avec ses specs. En revanche, la nouvelle interface ne dépend ni de la hauteur de ligne par défaut ni de la largeur des glyphes : hauteurs de ligne et pistes des pièces capturées fixées par les tokens, et ses tests passent dans Firefox sous macOS sans `test.fixme`.
- Suivi : aucun ticket ; règle à suivre en phase 2.
