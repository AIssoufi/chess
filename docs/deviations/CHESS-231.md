# Écarts de CHESS-231

Ticket : #231

## CHESS-231-E1 · D-003 reste ouvert alors que la lecture du PGN est construite

- Date : 2026-12-08 03:52
- Bloquant : non
- Constat : l'entrée D-003 de `docs/design/deviations.md` (écrite par CHESS-230) dit que les règles écrivent le PGN sans le lire, et propose A (garder l'écriture seule, tester contre des parties publiées) ou B (ajouter un lecteur PGN pour l'aller-retour), avec A construit en attendant. Elle ne mentionne pas #231, ouvert le 2026-12-07 en même temps que #230, qui demande justement ce lecteur et l'aller-retour (« Round trip: for the reference games of the export tests… »). Ce ticket construit donc l'option B : `parseSan` lit un coup en SAN anglaise, `parsePgn` lit une partie PGN, et les tests PGN font l'aller-retour.
- Choix provisoire : la ligne « Built meanwhile » de D-003 dit maintenant « A until #231, then B », et la ligne « Decision » reste « open », puisque la décision revient au propriétaire.
- Question : peut-on déplacer D-003 dans « Decided entries » avec « Decision: B, by the owner through #231, 2026-12-07 » ?
- Réponse : Oui : D-003 passe dans « Decided entries » avec la décision B, dans la pull request de CHESS-258.
- Suivi : fait dans CHESS-258.
