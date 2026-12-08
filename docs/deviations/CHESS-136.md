# Écarts de CHESS-136

Ticket : #136

## CHESS-136-E1 · Rechargement pendant le choix d'une promotion

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : le ticket demande d'enregistrer « the moves played (from, to and the chosen promotion) » après chaque coup, sans dire ce que devient un pion arrivé sur la dernière rangée dont la pièce n'est pas encore choisie quand la page se recharge. Ce coup n'est pas fini : le modèle attend `promote` avant de passer le trait.
- Choix provisoire : un coup n'est enregistré qu'une fois sa promotion choisie. Après un rechargement pendant le choix, le pion revient sur sa case de départ (avant-dernière rangée) et le même joueur rejoue ce coup ; le choix de la pièce se rouvre alors normalement. Le test `drops a move whose promotion is still to choose` de `test/main.test.js` le vérifie.
- Question : garder ce retour au coup précédent, ou rouvrir directement le choix de la pièce avec le pion déjà sur la dernière rangée ?
- Réponse : Garder le retour au coup précédent. Le cas est rare, aucun coup n'est perdu, et le joueur retrouve le choix de la pièce en rejouant. La partie locale de la phase 2 garde la même règle.
- Suivi : aucun.

## CHESS-136-E2 · Partie terminée retrouvée après un rechargement

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : le ticket ne dit pas ce que montre une partie finie (mat, pat, nulle) rechargée avant « Rejouer » ou « Nouvelle partie ». `docs/architecture.md` (section « Routes ») dit seulement que les modales ne survivent pas à un rechargement : « Modals, sheets, menus and toasts are states of these routes, not routes, except where a modal must survive a reload (none in the mockup) ».
- Choix provisoire : la page montre la position finale avec la ligne de résultat (« Échec et mat, les noirs gagnent. »), comme après « Voir la position », sans rouvrir la fenêtre de fin de partie ; l'échiquier ignore les clics et « Nouvelle partie » relance une partie. « Rejouer » et Échap oublient la partie, « Voir la position » la garde.
- Question : garder la position finale sans la fenêtre, ou rouvrir la fenêtre de fin de partie après le rechargement ?
- Réponse : Garder la position finale avec la ligne de résultat, sans rouvrir la fenêtre de fin de partie : c'est l'état « Voir la position », et l'architecture ne fait survivre aucune fenêtre à un rechargement.
- Suivi : aucun.
