# Mockup

The source of every artboard of the redesign mockup, exported from the design canvas « Échecs —
refonte chess.issoufi.fr » on 2026-12-07, and an index of them. A screenshot of each artboard is
in [`../screens/`](../screens/).

The screenshots were taken on 2026-12-07 in a headless Chromium with the three fonts of the design
installed, at one pixel per CSS pixel. They freeze the animations at an arbitrary instant, and the
« Favicon et icônes » artboard lacks its uploaded pictures: the icons themselves are in
[`../assets/`](../assets/).

These files are kept exactly as the canvas holds them, so that they can be compared with a later
export: Prettier skips this folder. Do not edit them; a change of the design is made in the canvas
and exported again.

## How to read an artboard

Each `*.dc.html` file is one artboard, written for the canvas runtime, which this repository does
not have: open the screenshot to see it, and read the source for the exact values.

- The markup inside `<x-dc>` is the screen. `{{name}}` is a value computed by the
  `class Component` script at the end of the file; `<sc-for>` repeats a block for a list and
  `<sc-if>` shows one on a condition.
- `<dc-import name="Board">` and `<dc-import name="Header">` insert the two shared components,
  [`Board.dc.html`](Board.dc.html) and [`Header.dc.html`](Header.dc.html), with their attributes as
  props. The `palette` prop of `Board` has values other than `classique`: they belong to visual
  directions that the owner did not keep. Only `classique` is the design.
- The inline styles are a picture of the result, not code to copy: the values they hold are the
  tokens of [`../tokens.json`](../tokens.json), and the components of
  [`../system/`](../system/) implement them. The Content Security Policy of the site refuses style
  attributes ([ADR 0018](../../decisions/0018-self-host-the-fonts-and-extend-the-csp.md)).
- The French texts are the copy of the site, except for two things: they use plain spaces before
  `:`, `!`, `?` and `;`, where the site uses a non-breaking space, and the figures, names and
  dates are examples.
- `href` attributes link the artboards to each other, as the site links its screens. The
  « Carte des actions » artboard ([`Carte-actions.dc.html`](Carte-actions.dc.html)) lists, for
  every button, link, tab, menu and list of the mockup, what it opens and on which artboard.
- Catalog artboards (Modales, Fins de partie, États vides, États sur place, Squelettes) show many
  states side by side, each with the action that opens it.
- The artboards whose name ends in `-clair` are the light theme of the artboard of the same name;
  `Main` and `Partie` have theirs in `Accueil-clair` and `Partie-clair`. The `Mobile-*` artboards
  are 390 px wide.

## Notes of the canvas

- **Capture effect** (Partie): the capture on d5 bursts the captured piece into 12 shards with a
  ripple, then the piece flies to the player's reserve. The knight selected on g5 shows its moves
  (dots) and its captures (rings). Every animation becomes a simple fade when the player reduces
  motion.
- **Spectators** (Spectateur): any guest may follow a public game through its link, without an
  account; a pseudo is enough to comment. The players do not see the spectators' thread during
  the game, only the number of spectators.
- **Mobile** (under 720 px): the header shrinks to 56 px and the navigation moves to a bottom bar
  (Jouer, Salon, Classement, Profil); in a game, the bottom bar becomes the action bar
  (Discussion, Coups, Retourner, Nulle, Abandon); the board takes the full width minus 16 px on
  each side; every modal becomes a sheet that slides up from the bottom and closes with a swipe;
  the lists of the lobby become tabs (Défis, En direct, Joueurs).
- **Light theme**: the same screens and components, only the token values change. Brass stays the
  color of the primary buttons and running clocks; as text or link color it becomes the dark
  brass `brass-ink`. Avatars keep their mid tones with a dark letter. The board and the pieces do
  not change. On the first visit the theme follows the device, dark if it says nothing; then the
  choice made in the header or the settings is kept.

## Index

### Home and game modes

Canvas page « Accueil et modes ».

| Artboard                       | File                                             | Size        | Screenshot                            |
| ------------------------------ | ------------------------------------------------ | ----------- | ------------------------------------- |
| Accueil (sombre)               | [`Main.dc.html`](Main.dc.html)                   | 1440 × 1760 | [view](../screens/Main.webp)          |
| Accueil (thème clair)          | [`Accueil-clair.dc.html`](Accueil-clair.dc.html) | 1440 × 1760 | [view](../screens/Accueil-clair.webp) |
| Contre l'ordinateur : réglages | [`Ordinateur.dc.html`](Ordinateur.dc.html)       | 1440 × 1100 | [view](../screens/Ordinateur.webp)    |

### Game and effects

Canvas page « Partie et effets ».

| Artboard                       | File                                                     | Size        | Screenshot                                |
| ------------------------------ | -------------------------------------------------------- | ----------- | ----------------------------------------- |
| Partie en cours (prise sur d5) | [`Partie.dc.html`](Partie.dc.html)                       | 1440 × 1000 | [view](../screens/Partie.webp)            |
| Fin de partie : victoire       | [`Victoire.dc.html`](Victoire.dc.html)                   | 1440 × 1000 | [view](../screens/Victoire.webp)          |
| Partie locale (même écran)     | [`Partie-locale.dc.html`](Partie-locale.dc.html)         | 1440 × 1000 | [view](../screens/Partie-locale.webp)     |
| Partie contre l'ordinateur     | [`Partie-ordinateur.dc.html`](Partie-ordinateur.dc.html) | 1440 × 1040 | [view](../screens/Partie-ordinateur.webp) |
| Partie en cours (thème clair)  | [`Partie-clair.dc.html`](Partie-clair.dc.html)           | 1440 × 1000 | [view](../screens/Partie-clair.webp)      |
| Catalogue des animations       | [`Effets.dc.html`](Effets.dc.html)                       | 1440 × 1080 | [view](../screens/Effets.webp)            |
| Composant échiquier            | [`Board.dc.html`](Board.dc.html)                         | 560 × 560   | [view](../screens/Board.webp)             |
| Composant en-tête              | [`Header.dc.html`](Header.dc.html)                       | 1440 × 76   | [view](../screens/Header.webp)            |
| Revoir la partie (analyse)     | [`Revoir.dc.html`](Revoir.dc.html)                       | 1440 × 1300 | [view](../screens/Revoir.webp)            |

### Lobby and spectators

Canvas page « Salon et spectateurs ».

| Artboard                               | File                                       | Size        | Screenshot                         |
| -------------------------------------- | ------------------------------------------ | ----------- | ---------------------------------- |
| Salon : trouver un joueur              | [`Salon.dc.html`](Salon.dc.html)           | 1440 × 1200 | [view](../screens/Salon.webp)      |
| Spectateur avec commentaires en direct | [`Spectateur.dc.html`](Spectateur.dc.html) | 1440 × 1040 | [view](../screens/Spectateur.webp) |

### Loading, network and errors

Canvas page « Chargement, réseau et erreurs ».

| Artboard                                   | File                                                   | Size        | Screenshot                               |
| ------------------------------------------ | ------------------------------------------------------ | ----------- | ---------------------------------------- |
| Chargement d'une partie (squelette)        | [`Chargement.dc.html`](Chargement.dc.html)             | 1440 × 1000 | [view](../screens/Chargement.webp)       |
| Squelettes : salon, profil, classement     | [`Squelettes.dc.html`](Squelettes.dc.html)             | 1440 × 1000 | [view](../screens/Squelettes.webp)       |
| Bandeaux d'état réseau                     | [`Reseau-etats.dc.html`](Reseau-etats.dc.html)         | 1440 × 1000 | [view](../screens/Reseau-etats.webp)     |
| Connexion lente                            | [`Connexion-lente.dc.html`](Connexion-lente.dc.html)   | 1440 × 1040 | [view](../screens/Connexion-lente.webp)  |
| Connexion perdue                           | [`Connexion-perdue.dc.html`](Connexion-perdue.dc.html) | 1440 × 1040 | [view](../screens/Connexion-perdue.webp) |
| Adversaire parti                           | [`Adversaire-parti.dc.html`](Adversaire-parti.dc.html) | 1440 × 1040 | [view](../screens/Adversaire-parti.webp) |
| Pas de connexion                           | [`Hors-ligne.dc.html`](Hors-ligne.dc.html)             | 1440 × 1000 | [view](../screens/Hors-ligne.webp)       |
| Partie introuvable / erreur                | [`Erreur.dc.html`](Erreur.dc.html)                     | 1440 × 1000 | [view](../screens/Erreur.webp)           |
| Squelettes : historique, revue, spectateur | [`Squelettes-suite.dc.html`](Squelettes-suite.dc.html) | 1440 × 1000 | [view](../screens/Squelettes-suite.webp) |

### Account and leaderboard

Canvas page « Compte et classement ».

| Artboard                  | File                                             | Size        | Screenshot                            |
| ------------------------- | ------------------------------------------------ | ----------- | ------------------------------------- |
| Connexion et inscription  | [`Connexion.dc.html`](Connexion.dc.html)         | 1440 × 1040 | [view](../screens/Connexion.webp)     |
| Profil et statistiques    | [`Profil.dc.html`](Profil.dc.html)               | 1440 × 1120 | [view](../screens/Profil.webp)        |
| Classement                | [`Classement.dc.html`](Classement.dc.html)       | 1440 × 1360 | [view](../screens/Classement.webp)    |
| Profil public d'un joueur | [`Profil-public.dc.html`](Profil-public.dc.html) | 1440 × 1160 | [view](../screens/Profil-public.webp) |
| Historique des parties    | [`Historique.dc.html`](Historique.dc.html)       | 1440 × 1200 | [view](../screens/Historique.webp)    |
| Paramètres                | [`Parametres.dc.html`](Parametres.dc.html)       | 1440 × 1560 | [view](../screens/Parametres.webp)    |

### Light theme

Canvas page « Thème clair ».

| Artboard                                                 | File                                                                 | Size        | Screenshot                                      |
| -------------------------------------------------------- | -------------------------------------------------------------------- | ----------- | ----------------------------------------------- |
| Contre l'ordinateur : réglages (clair)                   | [`Ordinateur-clair.dc.html`](Ordinateur-clair.dc.html)               | 1440 × 1100 | [view](../screens/Ordinateur-clair.webp)        |
| Fin de partie : victoire (clair)                         | [`Victoire-clair.dc.html`](Victoire-clair.dc.html)                   | 1440 × 1000 | [view](../screens/Victoire-clair.webp)          |
| Partie locale (même écran) (clair)                       | [`Partie-locale-clair.dc.html`](Partie-locale-clair.dc.html)         | 1440 × 1000 | [view](../screens/Partie-locale-clair.webp)     |
| Partie contre l'ordinateur (clair)                       | [`Partie-ordinateur-clair.dc.html`](Partie-ordinateur-clair.dc.html) | 1440 × 1040 | [view](../screens/Partie-ordinateur-clair.webp) |
| Revoir la partie (analyse) (clair)                       | [`Revoir-clair.dc.html`](Revoir-clair.dc.html)                       | 1440 × 1300 | [view](../screens/Revoir-clair.webp)            |
| Salon : trouver un joueur (clair)                        | [`Salon-clair.dc.html`](Salon-clair.dc.html)                         | 1440 × 1200 | [view](../screens/Salon-clair.webp)             |
| Spectateur avec commentaires en direct (clair)           | [`Spectateur-clair.dc.html`](Spectateur-clair.dc.html)               | 1440 × 1040 | [view](../screens/Spectateur-clair.webp)        |
| Chargement d'une partie (squelette) (clair)              | [`Chargement-clair.dc.html`](Chargement-clair.dc.html)               | 1440 × 1000 | [view](../screens/Chargement-clair.webp)        |
| Squelettes : salon, profil, classement (clair)           | [`Squelettes-clair.dc.html`](Squelettes-clair.dc.html)               | 1440 × 1000 | [view](../screens/Squelettes-clair.webp)        |
| Squelettes : historique, revue, spectateur (clair)       | [`Squelettes-suite-clair.dc.html`](Squelettes-suite-clair.dc.html)   | 1440 × 1000 | [view](../screens/Squelettes-suite-clair.webp)  |
| Bandeaux d'état réseau (clair)                           | [`Reseau-etats-clair.dc.html`](Reseau-etats-clair.dc.html)           | 1440 × 1000 | [view](../screens/Reseau-etats-clair.webp)      |
| Connexion lente (clair)                                  | [`Connexion-lente-clair.dc.html`](Connexion-lente-clair.dc.html)     | 1440 × 1040 | [view](../screens/Connexion-lente-clair.webp)   |
| Connexion perdue (clair)                                 | [`Connexion-perdue-clair.dc.html`](Connexion-perdue-clair.dc.html)   | 1440 × 1040 | [view](../screens/Connexion-perdue-clair.webp)  |
| Adversaire parti (clair)                                 | [`Adversaire-parti-clair.dc.html`](Adversaire-parti-clair.dc.html)   | 1440 × 1040 | [view](../screens/Adversaire-parti-clair.webp)  |
| Pas de connexion (clair)                                 | [`Hors-ligne-clair.dc.html`](Hors-ligne-clair.dc.html)               | 1440 × 1000 | [view](../screens/Hors-ligne-clair.webp)        |
| Partie introuvable / erreur (clair)                      | [`Erreur-clair.dc.html`](Erreur-clair.dc.html)                       | 1440 × 1000 | [view](../screens/Erreur-clair.webp)            |
| Connexion et inscription (clair)                         | [`Connexion-clair.dc.html`](Connexion-clair.dc.html)                 | 1440 × 1040 | [view](../screens/Connexion-clair.webp)         |
| Profil et statistiques (clair)                           | [`Profil-clair.dc.html`](Profil-clair.dc.html)                       | 1440 × 1120 | [view](../screens/Profil-clair.webp)            |
| Profil public d'un joueur (clair)                        | [`Profil-public-clair.dc.html`](Profil-public-clair.dc.html)         | 1440 × 1160 | [view](../screens/Profil-public-clair.webp)     |
| Historique des parties (clair)                           | [`Historique-clair.dc.html`](Historique-clair.dc.html)               | 1440 × 1200 | [view](../screens/Historique-clair.webp)        |
| Classement (clair)                                       | [`Classement-clair.dc.html`](Classement-clair.dc.html)               | 1440 × 1360 | [view](../screens/Classement-clair.webp)        |
| Paramètres (clair)                                       | [`Parametres-clair.dc.html`](Parametres-clair.dc.html)               | 1440 × 1560 | [view](../screens/Parametres-clair.webp)        |
| Modales de partie (clair)                                | [`Modales-partie-clair.dc.html`](Modales-partie-clair.dc.html)       | 1440 × 1640 | [view](../screens/Modales-partie-clair.webp)    |
| Fins de partie (clair)                                   | [`Fins-de-partie-clair.dc.html`](Fins-de-partie-clair.dc.html)       | 1440 × 2020 | [view](../screens/Fins-de-partie-clair.webp)    |
| Modales du salon (clair)                                 | [`Modales-salon-clair.dc.html`](Modales-salon-clair.dc.html)         | 1440 × 2520 | [view](../screens/Modales-salon-clair.webp)     |
| Modales du compte (clair)                                | [`Compte-modales-clair.dc.html`](Compte-modales-clair.dc.html)       | 1440 × 3320 | [view](../screens/Compte-modales-clair.webp)    |
| États vides (clair)                                      | [`Etats-vides-clair.dc.html`](Etats-vides-clair.dc.html)             | 1440 × 1500 | [view](../screens/Etats-vides-clair.webp)       |
| États sur place (bascules, menus, survol, focus) (clair) | [`Etats-sur-place-clair.dc.html`](Etats-sur-place-clair.dc.html)     | 1440 × 2200 | [view](../screens/Etats-sur-place-clair.webp)   |

### Mobile

Canvas page « Mobile ».

| Artboard                       | File                                                                 | Size       | Screenshot                                      |
| ------------------------------ | -------------------------------------------------------------------- | ---------- | ----------------------------------------------- |
| Accueil, mobile                | [`Mobile-accueil.dc.html`](Mobile-accueil.dc.html)                   | 390 × 2160 | [view](../screens/Mobile-accueil.webp)          |
| Salon, mobile                  | [`Mobile-salon.dc.html`](Mobile-salon.dc.html)                       | 390 × 1220 | [view](../screens/Mobile-salon.webp)            |
| Partie, mobile                 | [`Mobile-partie.dc.html`](Mobile-partie.dc.html)                     | 390 × 844  | [view](../screens/Mobile-partie.webp)           |
| Modale en feuille (abandonner) | [`Mobile-sheet.dc.html`](Mobile-sheet.dc.html)                       | 390 × 844  | [view](../screens/Mobile-sheet.webp)            |
| Promotion, mobile              | [`Mobile-promotion.dc.html`](Mobile-promotion.dc.html)               | 390 × 844  | [view](../screens/Mobile-promotion.webp)        |
| Spectateur, mobile             | [`Mobile-spectateur.dc.html`](Mobile-spectateur.dc.html)             | 390 × 844  | [view](../screens/Mobile-spectateur.webp)       |
| Salon, en direct, mobile       | [`Mobile-salon-direct.dc.html`](Mobile-salon-direct.dc.html)         | 390 × 844  | [view](../screens/Mobile-salon-direct.webp)     |
| Salon, joueurs, mobile         | [`Mobile-salon-joueurs.dc.html`](Mobile-salon-joueurs.dc.html)       | 390 × 960  | [view](../screens/Mobile-salon-joueurs.webp)    |
| Recherche d’adversaire, mobile | [`Mobile-recherche.dc.html`](Mobile-recherche.dc.html)               | 390 × 844  | [view](../screens/Mobile-recherche.webp)        |
| Feuille des coups, mobile      | [`Mobile-coups.dc.html`](Mobile-coups.dc.html)                       | 390 × 844  | [view](../screens/Mobile-coups.webp)            |
| Chargement, mobile             | [`Mobile-chargement.dc.html`](Mobile-chargement.dc.html)             | 390 × 844  | [view](../screens/Mobile-chargement.webp)       |
| Connexion perdue, mobile       | [`Mobile-connexion-perdue.dc.html`](Mobile-connexion-perdue.dc.html) | 390 × 844  | [view](../screens/Mobile-connexion-perdue.webp) |
| Hors ligne, mobile             | [`Mobile-hors-ligne.dc.html`](Mobile-hors-ligne.dc.html)             | 390 × 844  | [view](../screens/Mobile-hors-ligne.webp)       |
| Classement, mobile             | [`Mobile-classement.dc.html`](Mobile-classement.dc.html)             | 390 × 960  | [view](../screens/Mobile-classement.webp)       |
| Contre l’ordinateur, mobile    | [`Mobile-ordinateur.dc.html`](Mobile-ordinateur.dc.html)             | 390 × 960  | [view](../screens/Mobile-ordinateur.webp)       |
| Connexion, mobile              | [`Mobile-connexion.dc.html`](Mobile-connexion.dc.html)               | 390 × 1000 | [view](../screens/Mobile-connexion.webp)        |
| Profil, mobile                 | [`Mobile-profil.dc.html`](Mobile-profil.dc.html)                     | 390 × 1560 | [view](../screens/Mobile-profil.webp)           |
| Historique, mobile             | [`Mobile-historique.dc.html`](Mobile-historique.dc.html)             | 390 × 1000 | [view](../screens/Mobile-historique.webp)       |
| Revoir la partie, mobile       | [`Mobile-revoir.dc.html`](Mobile-revoir.dc.html)                     | 390 × 900  | [view](../screens/Mobile-revoir.webp)           |
| Paramètres, mobile             | [`Mobile-parametres.dc.html`](Mobile-parametres.dc.html)             | 390 × 1560 | [view](../screens/Mobile-parametres.webp)       |

### Modals, game endings and empty states

Canvas page « Modales, fins et états vides ».

| Artboard                                         | File                                                 | Size        | Screenshot                              |
| ------------------------------------------------ | ---------------------------------------------------- | ----------- | --------------------------------------- |
| Modales de partie                                | [`Modales-partie.dc.html`](Modales-partie.dc.html)   | 1440 × 1640 | [view](../screens/Modales-partie.webp)  |
| Fins de partie                                   | [`Fins-de-partie.dc.html`](Fins-de-partie.dc.html)   | 1440 × 2020 | [view](../screens/Fins-de-partie.webp)  |
| Modales du salon                                 | [`Modales-salon.dc.html`](Modales-salon.dc.html)     | 1440 × 2520 | [view](../screens/Modales-salon.webp)   |
| Modales du compte                                | [`Compte-modales.dc.html`](Compte-modales.dc.html)   | 1440 × 3320 | [view](../screens/Compte-modales.webp)  |
| États vides                                      | [`Etats-vides.dc.html`](Etats-vides.dc.html)         | 1440 × 1500 | [view](../screens/Etats-vides.webp)     |
| États sur place (bascules, menus, survol, focus) | [`Etats-sur-place.dc.html`](Etats-sur-place.dc.html) | 1440 × 2200 | [view](../screens/Etats-sur-place.webp) |

### For the implementing agent

Canvas page « Pour l'agent ».

| Artboard          | File                                             | Size        | Screenshot                            |
| ----------------- | ------------------------------------------------ | ----------- | ------------------------------------- |
| Carte des actions | [`Carte-actions.dc.html`](Carte-actions.dc.html) | 1440 × 3960 | [view](../screens/Carte-actions.webp) |
| Favicon et icônes | [`Favicon.dc.html`](Favicon.dc.html)             | 1440 × 1100 | [view](../screens/Favicon.webp)       |
