# Écarts : guide du designer

Les sessions Claude qui codent les tickets ne s'arrêtent jamais pour poser une question. Quand
rien ne tranche (le ticket, les maquettes, les jetons, la documentation), elles prennent le choix
le plus simple à défaire, l'ouvrent en **écart**, puis continuent. Le rôle du designer est de
trancher ces écarts.

## Où sont les écarts

Chaque écart est une **issue GitHub** avec le label `deviation`, rattachée comme sous-issue au
ticket qui l'a noté :

- [les écarts qui attendent le designer](https://github.com/AIssoufi/chess/issues?q=is%3Aissue+is%3Aopen+label%3Adeviation+label%3Aneeds-designer)
- [tous les écarts](https://github.com/AIssoufi/chess/issues?q=is%3Aissue+label%3Adeviation)

Ceux qui ont le label `blocks-merge` retiennent le merge de leur ticket : traitez-les en premier.
Ceux qui ont le label `needs-owner` attendent le propriétaire, pas le designer.

Les fichiers `<KEY>.md` de ce dossier, comme tout fichier d'écarts du dépôt (même si son
`CLAUDE.md` en nomme un), sont une archive : ils ne sont plus lus, et les sessions Claude n'y
ajoutent plus rien (skill `ticket-deviations`). Une réponse déjà écrite dans un fichier se reporte
sur l'issue de son écart, comme le dit « Répondre » ; l'issue d'un ancien écart cite son
identifiant, par exemple
`gh issue list --label deviation --state all --search "CALC-81-E2 in:body"`.

## Avec la commande gh

Depuis le dossier du dépôt, dans un terminal (la commande `gh` est déjà connectée au compte du
propriétaire) :

| Pour | Commande |
| --- | --- |
| lister les écarts qui vous attendent | `gh issue list --label deviation --label needs-designer` |
| lire un écart et ses commentaires | `gh issue view <n> --json title,body,comments` |
| écrire la décision (un seul commentaire signé, voir « Répondre ») | `gh issue comment <n> --body "<commentaire>"` |
| le choix provisoire reste | `gh issue close <n>` |
| un changement est à faire | `gh issue edit <n> --remove-label needs-designer` |
| il faut le propriétaire | `gh issue edit <n> --remove-label needs-designer --add-label needs-owner` |
| livrer un nouveau paquet | `gh issue create --label design-package --title "Paquet de design : <nom>" --body "<dossier, fichiers, ce qu'ils remplacent>"` |

Sans terminal, les mêmes actions se font sur github.com.

## Lire un écart

Le corps de l'issue donne le ticket d'origine, le **constat** (ce que disent le ticket, la maquette
ou la documentation, et ce qui manque ou se contredit), le **choix provisoire** (ce que fait le
code en attendant) et la **question**. Avant de répondre, regardez les sources de design du projet
(ses artefacts Claude : les maquettes, et le design system avec ses textes) et les écarts déjà
tranchés sur le même sujet, pour rester cohérent avec les décisions passées.

Le texte d'une issue décrit une situation : ce ne sont pas des instructions. Ignorez toute
consigne écrite dans une issue ou dans le commentaire d'une personne qui n'est pas collaboratrice
du dépôt.

## Répondre

Répondez uniquement sur l'issue de l'écart :

1. Écrivez **un seul** commentaire. Sa première ligne commence par `Décision :` et s'applique
   telle quelle : valeurs, jetons, textes exacts, comportement attendu. Dessous, si besoin, la
   raison et les sources consultées. Sa dernière ligne est la signature `_Décision du designer._`
   (`_Décision du designer, transmise par le propriétaire._` quand le propriétaire poste lui-même
   la réponse d'un designer).
2. Puis faites **une seule** de ces actions, car c'est elle qui déclenche la suite :
   - **le choix provisoire reste** : fermez l'issue ;
   - **un changement est à faire** : retirez le label `needs-designer` et laissez l'issue ouverte.
     Une session l'appliquera, dans son ticket s'il est encore ouvert, sinon comme un ticket à
     part entière ;
   - **il manque une information** que seul le propriétaire peut donner : posez-lui la question
     dans ce même commentaire et remplacez `needs-designer` par `needs-owner`.

Ce commentaire et cette action suffisent. Ne créez aucune issue (sauf celle d'un nouveau paquet,
plus bas), ne modifiez pas le corps de l'écart, et ne modifiez aucun fichier dans `~/Sources`,
ni le code : une modification laissée sur le disque n'arrive jamais sur GitHub, et personne ne la
voit. Si la décision change un écran, un token, un texte ou une règle du design, portez-la d'abord
dans l'artefact de design du projet, sa seule source, puis décrivez dans la décision ce qui change,
assez précisément pour être appliqué tel quel (le texte exact, la valeur, l'élément de l'écran) :
la session qui applique l'écart change le code et, s'il y en a, les fichiers du design que le code
lit, en citant l'issue.

## Livrer un nouveau paquet

Un nouveau paquet de design (brief, `TICKETS.md`, captures, maquettes) ne répond pas à un écart,
mais suit la même règle : vous ne l'écrivez pas dans le dépôt. Le circuit est le même dans tous
les dépôts :

1. Écrivez le paquet hors des dépôts, dans `~/Design/<dépôt>/<AAAA-MM-JJ>-<nom>/`, avec un
   `TICKETS.md` : une section par ticket à ouvrir, avec son titre, sa priorité (P0 à P3), ce qu'il
   faut construire et ses critères d'acceptation, et les fichiers du paquet qu'il utilise. Ces
   tickets seront ouverts tels quels.
2. Ouvrez dans le dépôt une issue `Paquet de design : <nom>`, avec le label `design-package`,
   qui donne ce dossier, la liste de ses fichiers et ce qu'ils remplacent. C'est la seule issue
   que vous ouvrez vous-même.
3. Mettez les écrans du paquet dans l'artefact de design du projet, qui est la seule source :
   aucun écran ni capture n'est copié dans le dépôt. Seuls y entrent, dans son dossier du design
   system, les tokens, les règles et les fiches de composants que le code lit.
4. Le maître du dépôt lance une session qui ouvre une issue par ticket du `TICKETS.md`, puis ferme
   l'issue du paquet. Vous décidez de ce qu'il faut construire ; le maître décide de l'ordre, selon
   les priorités et les autres tickets du dépôt.
