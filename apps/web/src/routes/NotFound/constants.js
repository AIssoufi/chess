/**
 * The texts of the not-found screen, as the decision of #278 words them after the « Erreur »
 * artboard. Its document keeps the shorter name of `SCREEN_NAMES.notFound` (#298).
 */
export const NOT_FOUND_TEXTS = Object.freeze({
  /** The label above the heading. */
  code: 'Erreur 404',
  /** The heading of the screen. */
  heading: 'Cette page est introuvable',
  /** The sentence under the heading, with a no-break space before its colon. */
  explanation:
    "Cette case n'existe pas sur l'échiquier\u00a0: l'adresse est peut-être mal écrite, ou la " +
    'page a été déplacée.',
  /** The primary action, which leads to the home screen. */
  backHome: "Retour à l'accueil",
  /** The secondary action, which starts a game on one screen. */
  newGame: 'Nouvelle partie',
});
