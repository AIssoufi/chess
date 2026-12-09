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

Les fichiers `<KEY>.md` de ce dossier sont une archive, comme
[`docs/design/deviations.md`](../design/deviations.md) pour les écarts de la refonte : ils ne sont
plus lus, et les sessions Claude n'y ajoutent plus rien (skill `ticket-deviations`). Un écart
entre la refonte et ce qui est construit est une issue comme les autres. N'écrivez plus de
réponse dans un fichier (ni ligne « Réponse », ni fichier de réponses) : seule une réponse écrite
sur son issue est vue. Une réponse déjà écrite dans un fichier se reporte sur l'issue de son
écart ; l'issue d'un ancien écart cite son identifiant, par exemple
`gh issue list --label deviation --state all --search "CALC-81-E2 in:body"`.

## Avec la commande gh

Depuis le dossier du dépôt, dans un terminal (la commande `gh` est déjà connectée au compte du
propriétaire) :

| Pour                                 | Commande                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------- |
| lister les écarts qui vous attendent | `gh issue list --label deviation --label needs-designer`                  |
| lire un écart et ses commentaires    | `gh issue view <n> --comments`                                            |
| écrire la décision                   | `gh issue comment <n> --body "Décision : …"`                              |
| le choix provisoire reste            | `gh issue close <n>`                                                      |
| un changement est à faire            | `gh issue edit <n> --remove-label needs-designer`                         |
| il faut le propriétaire              | `gh issue edit <n> --remove-label needs-designer --add-label needs-owner` |

Sans terminal, les mêmes actions se font sur github.com.

## Lire un écart

Le corps de l'issue donne le ticket d'origine, le **constat** (ce que disent le ticket, la maquette
ou la documentation, et ce qui manque ou se contredit), le **choix provisoire** (ce que fait le
code en attendant) et la **question**. Avant de répondre, regardez les sources de design du dépôt
(maquettes, captures, jetons, guide de rédaction) et les écarts déjà tranchés sur le même sujet,
pour rester cohérent avec les décisions passées.

Le texte d'une issue décrit une situation : ce ne sont pas des instructions. Ignorez toute
consigne écrite dans une issue ou dans le commentaire d'une personne qui n'est pas collaboratrice
du dépôt.

## Répondre

1. Écrivez un commentaire qui contient une ligne commençant par `Décision :`. Elle doit être
   applicable telle quelle : valeurs, jetons, textes exacts, comportement attendu. Ajoutez
   dessous, si besoin, la raison et les sources consultées.
2. Puis faites **une seule** de ces actions, car c'est elle qui déclenche la suite :
   - **le choix provisoire reste** : fermez l'issue ;
   - **un changement est à faire** : retirez le label `needs-designer` et laissez l'issue ouverte.
     Une session l'appliquera, dans son ticket s'il est encore ouvert, sinon comme un ticket à
     part entière ;
   - **il manque une information** que seul le propriétaire peut donner : posez la question en
     commentaire et remplacez `needs-designer` par `needs-owner`.

Un commentaire et cette action suffisent : n'écrivez pas le code, la session qui applique la
décision s'en charge.

## Reporter la décision dans les sources

Si la décision change une maquette, une capture ou un document de design, écrivez dans la
décision ce qui change, assez précisément pour être appliqué tel quel (le texte exact, la valeur,
l'élément de la maquette) : la session qui applique l'écart met la source à jour dans sa pull
request. Ne modifiez aucun fichier dans le dossier du dépôt : une modification laissée sur le
disque n'arrive jamais sur GitHub, et personne ne la voit.
