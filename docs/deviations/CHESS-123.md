# Écarts de CHESS-123

Ticket : #123

## CHESS-123-E1 · Créer le monitor de disponibilité externe (étape manuelle du propriétaire)

- Date : 2026-12-08 01:14
- Bloquant : non
- Constat : le ticket [#123](https://github.com/AIssoufi/chess/issues/123) demande « An external monitor checks the home page at least every 15 minutes and alerts the owner (manual step) ». Il faut un compte du propriétaire chez un service de surveillance, qu'une session ne peut pas créer, et le ticket ne nomme pas de service. Le problème est toujours là : depuis fin octobre 2026, `live-check.yml` n'a tourné qu'environ 3 fois par jour au lieu de 24, avec jusqu'à 27 heures entre deux passages.
- Choix provisoire : le README (section « Uptime monitor settings ») décrit un monitor UptimeRobot, offre gratuite (50 monitors, toutes les 5 minutes, réservée à un usage personnel non commercial) : type « Keyword », URL `https://chess.issoufi.fr/`, mot-clé `Jeu d'échecs`, alerte quand le mot-clé est absent, intervalle de 5 minutes, alerte par e-mail au propriétaire. Le ticket #123 reste ouvert tant que le monitor n'existe pas.
- Question : peux-tu créer ce monitor UptimeRobot avec ces réglages, puis fermer #123 ? Si tu préfères un autre service, lequel, pour que le README le nomme ?
- Réponse : le monitor existe chez Better Stack au lieu d'UptimeRobot (super maître, au nom du propriétaire, sur #260) : « Échecs accueil », type mot-clé, URL `https://chess.issoufi.fr/`, alerte quand `Jeu d'échecs` manque, vérification toutes les 3 minutes, alerte par e-mail au propriétaire, vert depuis sa création le 2026-12-08. Le compte Better Stack gratuit du propriétaire surveille déjà ses autres sites, et toutes les alertes arrivent au même endroit.
- Suivi : le README (puce « Live check » et section « Uptime monitor settings ») et l'ADR 0010 nomment Better Stack et ces réglages ; #123 et #260 se ferment avec la PR.
