# Écarts de CHESS-230

Ticket : #230

## CHESS-230-E1 · Valeur de la balise Termination du PGN

- Date : 2026-12-08 03:00
- Bloquant : non
- Constat : le ticket (#230) demande que les parties finies par mat, pat, chaque règle de nulle, ou non finies, donnent « the right result tag and termination », sans dire quelles valeurs écrire dans `Termination`. La norme PGN (section 9.8.1) n'en connaît que huit : `normal`, `time forfeit`, `abandoned`, `unterminated`, `adjudication`, `rules infraction`, `emergency`, `death`. Un mat, un pat, une nulle par répétition, par la règle des 50 coups ou par matériel insuffisant, un abandon et une nulle par accord sont tous `normal` : la raison exacte de la fin n'apparaît donc pas dans le PGN partagé. D'autres sites écrivent une phrase libre (« Alice won by checkmate »), hors norme.
- Choix provisoire : les valeurs de la norme. `toPgn` écrit `normal` pour toute fin décidée par les règles (mat, pat, règles de nulle) et, pour une partie que les règles ne terminent pas, la valeur passée en paramètre (`time forfeit` pour une chute du drapeau, `abandoned`…), sinon `normal` si un résultat est donné et `unterminated` sinon. La raison exacte reste dans la colonne `end_reason` de la table `game` prévue par l'architecture. Changer de valeurs ne touche qu'une fonction et ses tests.
- Question : le PGN partagé depuis l'écran d'analyse doit-il garder les valeurs de la norme (`normal`, `time forfeit`…), ou dire la raison exacte de la fin (par exemple `Termination "checkmate"`, ou un commentaire final `{Nulle par répétition}`), au prix d'un PGN que d'autres logiciels liront moins bien ?
- Réponse : Garder les valeurs de la norme. Le PGN partagé doit rester lisible par tous les logiciels ; la raison exacte de la fin reste dans `end_reason` et s'affiche à l'écran.
- Suivi : aucun.
