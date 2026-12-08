# Écarts de CHESS-123

Ticket : #123

## CHESS-123-E1 · Créer le monitor de disponibilité externe (étape manuelle du propriétaire)

- Date : 2026-12-08 01:14
- Bloquant : non
- Constat : le ticket [#123](https://github.com/AIssoufi/chess/issues/123) demande « An external monitor checks the home page at least every 15 minutes and alerts the owner (manual step) ». Il faut un compte du propriétaire chez un service de surveillance, qu'une session ne peut pas créer, et le ticket ne nomme pas de service. Le problème est toujours là : depuis fin octobre 2026, `live-check.yml` n'a tourné qu'environ 3 fois par jour au lieu de 24, avec jusqu'à 27 heures entre deux passages.
- Choix provisoire : le README (section « Uptime monitor settings ») décrit un monitor UptimeRobot, offre gratuite (50 monitors, toutes les 5 minutes, réservée à un usage personnel non commercial) : type « Keyword », URL `https://chess.issoufi.fr/`, mot-clé `Jeu d'échecs`, alerte quand le mot-clé est absent, intervalle de 5 minutes, alerte par e-mail au propriétaire. Le ticket #123 reste ouvert tant que le monitor n'existe pas.
- Question : peux-tu créer ce monitor UptimeRobot avec ces réglages, puis fermer #123 ? Si tu préfères un autre service, lequel, pour que le README le nomme ?
- Réponse : UptimeRobot convient, avec les réglages du README. Le propriétaire crée le monitor avec son propre compte, puis ferme #123. La phase 2 remplace la page d'accueil : le ticket qui change son titre garde « Jeu d'échecs » dans la page servie, ou met à jour le mot-clé du README et demande au propriétaire de changer celui du monitor.
- Suivi : action du propriétaire (créer le monitor, fermer #123).
