/**
 * The texts of the promotion choice, in French, as the "Modales de partie" and "Mobile promotion"
 * artboards write them. The hint follows the way the player plays (deviation #313): with a mouse or
 * a trackpad, Escape cancels; on a touch screen alone, a press beside the choice does, or, in the
 * sheet of a phone, a drag of the sheet down.
 */
export const PROMOTION_TEXTS = Object.freeze({
  title: 'Promouvoir le pion en',
  pointerHint: 'Échap annule le coup · Dame présélectionnée',
  touchHint: 'Touchez à côté pour annuler · Dame présélectionnée',
  sheetTouchHint: 'Glisser la feuille vers le bas annule le coup.',
});

/** The name of each piece the pawn may become, which its button reads, in French. */
export const PROMOTION_LABELS = Object.freeze({
  queen: 'Dame',
  rook: 'Tour',
  bishop: 'Fou',
  knight: 'Cavalier',
});
