import { ROUTE_PATHS } from '../constants.js';

/**
 * The texts of the « Hors ligne » state, after the « Hors ligne » artboards. The sentence keeps the
 * first one of the desktop artboard alone: the rest speaks of an online game and of its clock,
 * which phase 2 does not have yet (#301, deviation of #363).
 */
export const OFFLINE_TEXTS = Object.freeze({
  /** The pill above the heading. */
  label: 'Hors ligne',
  /** The heading of the screen. */
  heading: 'Pas de connexion internet',
  /** The sentence under the heading. */
  explanation: 'Impossible de joindre le serveur pour l’instant.',
  /** The button that tries again. */
  retry: 'Réessayer',
  /** The caption of the ways to play that need no network. */
  availableOffline: 'Disponible sans internet',
});

/**
 * The ways to play that need no network, as the « Hors ligne » artboards list them, each with the
 * screen it opens (« Carte des actions »: « Partie locale / Réglages »): its name, and what it says
 * of itself on a wide screen.
 */
export const OFFLINE_CHOICES = Object.freeze([
  Object.freeze({
    path: ROUTE_PATHS.localGame,
    title: 'Jouer à deux sur cet écran',
    text: 'La partie locale fonctionne entièrement hors ligne.',
  }),
  Object.freeze({
    path: ROUTE_PATHS.computerSettings,
    title: 'Jouer contre l’ordinateur',
    text: 'Le moteur tourne dans votre navigateur, sans serveur.',
  }),
]);

/** The side of the icon of the network in the badge of the picture, in CSS pixels. */
export const BADGE_ICON_SIZE_PX = 22;

/** The side of the icon of the network in the tile that stands for the picture on a phone. */
export const TILE_ICON_SIZE_PX = 34;
