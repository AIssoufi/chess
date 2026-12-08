# Écarts de CHESS-194

Ticket : #194

## CHESS-194-E1 · Mesure sur un vrai iPhone non faite

- Date : 2026-12-08 02:04
- Bloquant : non
- Constat : le premier critère du ticket (#194) demande de lire d'abord ce que propose « Ajouter à l'écran d'accueil » sur un vrai iPhone sans l'icône, et de fermer le ticket sans changement si l'icône des échecs s'y montre déjà. La session n'a pas d'iPhone : la mesure n'a pas pu être faite.
- Choix provisoire : les icônes sont livrées sans la mesure. Elles ne changent rien à la page elle-même : si iOS montrait déjà l'icône des échecs, elles ne coûtent que deux petits fichiers PNG (moins de 4 Ko en tout). L'icône de l'écran d'accueil (`apple-touch-icon.png`, 180 × 180) est le favicon du site, le pion sur les quatre cases de l'échiquier, sans ses coins arrondis, qu'iOS arrondit lui-même (voir D-002 de `docs/design/deviations.md`).
- Question : une fois le changement en ligne, pouvez-vous, sur un iPhone dans Safari, ouvrir https://chess.issoufi.fr, faire « Partager › Ajouter à l'écran d'accueil » et confirmer que l'icône proposée est bien le pion sur l'échiquier, aux coins arrondis et sans bord noir ?
- Réponse : Le propriétaire fait la vérification sur un iPhone ; son résultat sera noté ici. Les icônes restent en ligne d'ici là : elles ne coûtent presque rien si iOS montrait déjà l'icône.
- Suivi : vérification du propriétaire sur iOS.
