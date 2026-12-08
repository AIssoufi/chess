# Écarts de CHESS-193

Ticket : #193

## CHESS-193-E1 · Mesure sur un vrai iPhone ou iPad non faite

- Date : 2026-12-08 00:55
- Bloquant : non
- Constat : le premier critère du ticket (#193) demande de lire d'abord, sur un vrai iPhone ou iPad dans Safari, la couleur du libellé « Nouvelle partie », et de fermer le ticket sans changement s'il n'est pas bleu. La session n'a pas d'appareil iOS, et l'émulation iPhone de Playwright applique les styles de Safari de bureau, qui peignent ce libellé en noir : la mesure n'a pas pu être faite.
- Choix provisoire : le correctif est livré sans la mesure. Les libellés des boutons orange (« Nouvelle partie », « Rejouer ! », « Voir la position ») et les pièces du choix de promotion prennent une couleur explicite, le gris foncé des titres du dialogue de fin (voir CHESS-193-E2). Sur ordinateur, ils étaient déjà presque noirs : si Safari sur iOS ne les peignait pas en bleu, rien ne change pour les joueurs. Un test du navigateur (`e2e/contrast.spec.js`) rend aux boutons le bleu de Safari sur iOS sous les règles du jeu, et échoue si l'une d'elles perd sa couleur.
- Question : une fois le changement en ligne, pouvez-vous ouvrir le site sur un iPhone ou un iPad, dans Safari, et confirmer que ces libellés et les pièces de la promotion sont gris foncé, et non bleus ?
- Réponse : Le propriétaire fait la vérification sur un iPhone ou un iPad ; son résultat sera noté ici. Rien à faire d'ici là : le correctif ne change rien si Safari ne peignait pas ces libellés en bleu.
- Suivi : vérification du propriétaire sur iOS.

## CHESS-193-E2 · Couleur du texte des boutons orange et des pièces de la promotion

- Date : 2026-12-08 00:55
- Bloquant : non
- Constat : le ticket (#193) propose « an explicit dark color » sans en donner la valeur. Jusqu'ici, ces libellés prenaient la couleur par défaut du navigateur : noir sur Chrome, noir à 85 % sur Safari de bureau, et sans doute le bleu système (`#007AFF`) sur iPhone et iPad, à 1,86:1 sur l'orange.
- Choix provisoire : `#222`, le gris foncé des titres du dialogue de fin (« Échec et mat ! »), pour les libellés des boutons orange et les pièces du choix de promotion : 7,38:1 sur l'orange `#ff9800` et 15,91:1 sur le blanc, au-delà du 4,5:1 du WCAG AA. Les fonds, survol compris, ne changent pas. Une ligne par règle dans `app/css/style.css`.
- Question : garder ce gris foncé, ou prendre une autre couleur, le noir pur par exemple ?
- Réponse : Garder `#222` : son contraste dépasse largement le minimum, et il reprend la couleur des titres du dialogue. La phase 2 remplace ces boutons par ceux du design system.
- Suivi : aucun.
