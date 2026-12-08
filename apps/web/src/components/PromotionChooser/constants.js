/** The texts of the promotion choice, in French, as the "Modales de partie" artboard writes them. */
export const PROMOTION_TEXTS = Object.freeze({
  title: 'Promouvoir le pion en',
  hint: 'Échap annule le coup · Dame présélectionnée',
});

/** The name of each piece the pawn may become, which its button reads, in French. */
export const PROMOTION_LABELS = Object.freeze({
  queen: 'Dame',
  rook: 'Tour',
  bishop: 'Fou',
  knight: 'Cavalier',
});

/** The key that cancels the promotion, and the move with it. */
export const CANCEL_KEY = 'Escape';

/** The key that moves the focus between the pieces, which the choice keeps inside itself. */
export const FOCUS_KEY = 'Tab';
