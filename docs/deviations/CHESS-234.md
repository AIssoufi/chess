# Écarts de CHESS-234

Ticket : #234

## CHESS-234-E1 · La PR attend la fusion de la mise à jour Dependabot #236

- Date : 2026-12-08 02:34
- Bloquant : oui
- Constat : le ticket [#234](https://github.com/AIssoufi/chess/issues/234) dit « Once the Dependabot update that brings `eslint` 10.15.0 or later has merged ». Cette mise à jour est la PR Dependabot [#236](https://github.com/AIssoufi/chess/pull/236) (`eslint` 10.13.0 → 10.16.0), verte mais pas encore fusionnée. Sans elle, retirer l'override ferait revenir `minimatch` 10, vulnérable.
- Choix provisoire : la branche `CHESS-234` reprend le commit de #236 (cherry-pick, même contenu), puis retire l'override, pour que la CI vérifie l'état final. La PR ne fusionne pas avant #236 : une fois #236 fusionnée, la branche est rebasée sur `master`, le commit repris disparaît, et il ne reste que le retrait de l'override.
- Question : fusionnez-vous #236 (après quoi la session rebase et fusionne cette PR), ou préférez-vous fusionner cette PR telle quelle, mise à jour Dependabot comprise, et fermer #236 ?
- Réponse : Fusionner d'abord la PR Dependabot #236, puis rebaser la branche `CHESS-234` sur `master` et fusionner sa PR, qui ne retire alors que l'override. #236 garde son propre historique et ses huit autres mises à jour.
- Suivi : fusion de #236 par le propriétaire, puis rebase de #253.

## CHESS-234-E2 · La plage `^11.0.5` admet encore des versions vulnérables

- Date : 2026-12-08 02:34
- Bloquant : non
- Constat : le ticket dit « If a parent still asks for a vulnerable range, keep the override and update its comment instead ». `eslint` 10.16.0 et `@eslint/config-array` 0.23.7 demandent `minimatch ^11.0.5`. Cette plage admet 11.0.5 à 11.0.9, touchées par [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) (gravité moyenne, jusqu'à 11.0.7) et [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) (faible, 11.0.6 à 11.0.9). Pourtant, le même ticket et le commentaire de l'override prévoyaient de le retirer dès que les parents demanderaient `^11.0.5`. Par ailleurs, la CI lance `pnpm audit --audit-level high`, qui ne signalerait pas un retour à ces versions.
- Choix provisoire : l'override est retiré, comme le ticket le propose. Le lockfile garde `minimatch` 11.0.10, pnpm ne descend jamais de version, et une résolution neuve prend la plus haute de la plage (11.0.11 aujourd'hui). Pour revenir en arrière, il suffit de remettre deux lignes dans `pnpm-workspace.yaml`.
- Question : retirer l'override vous convient-il, ou faut-il le garder comme plancher à 11.0.10 tant que les parents demandent `^11.0.5` ?
- Réponse : Retirer l'override convient : `minimatch` ne sert qu'aux outils de développement, le lockfile garde 11.0.10, et une résolution neuve prend la version la plus haute de la plage.
- Suivi : aucun.
