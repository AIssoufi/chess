import { DRAW_REASONS, SPECIAL_MOVES } from '@chess/rules';
import { AGREED_DRAW_REASON } from '../constants.js';

/** The non-breaking space that French puts before `:`, `!`, `?` and `;`. */
export const NBSP = String.fromCodePoint(0xa0);

/** The name of each piece read by screen readers, by type then by color, in French. */
export const PIECE_LABELS = Object.freeze({
  king: Object.freeze({ white: 'roi blanc', black: 'roi noir' }),
  queen: Object.freeze({ white: 'dame blanche', black: 'dame noire' }),
  rook: Object.freeze({ white: 'tour blanche', black: 'tour noire' }),
  bishop: Object.freeze({ white: 'fou blanc', black: 'fou noir' }),
  knight: Object.freeze({ white: 'cavalier blanc', black: 'cavalier noir' }),
  pawn: Object.freeze({ white: 'pion blanc', black: 'pion noir' }),
});

/** The name of each piece type without its color, such as in `promu en dame`, in French. */
export const PIECE_TYPE_LABELS = Object.freeze({
  king: 'roi',
  queen: 'dame',
  rook: 'tour',
  bishop: 'fou',
  knight: 'cavalier',
  pawn: 'pion',
});

/** The name of each side, such as in `Aux blancs de jouer`, in French. */
export const SIDE_LABELS = Object.freeze({
  white: 'blancs',
  black: 'noirs',
});

/** The name of each special move, in French, that the announcement of a move reads. */
export const SPECIAL_MOVE_LABELS = Object.freeze({
  [SPECIAL_MOVES.kingsideCastling]: 'petit-roque',
  [SPECIAL_MOVES.queensideCastling]: 'grand-roque',
  [SPECIAL_MOVES.enPassant]: 'en-passant',
});

/** The reason of each draw, such as in `Match nul : …`, in French. */
export const DRAW_REASON_LABELS = Object.freeze({
  [DRAW_REASONS.insufficientMaterial]: 'matériel insuffisant pour mater',
  [DRAW_REASONS.fiftyMoveRule]: 'cinquante coups sans prise ni mouvement de pion',
  [DRAW_REASONS.threefoldRepetition]: 'position répétée trois fois',
  [AGREED_DRAW_REASON]: 'd’un commun accord',
});

/** What a screen reader says for a square that holds no piece. */
export const EMPTY_SQUARE_LABEL = 'vide';

/** What a screen reader adds after a square that the selected piece can move to. */
export const POSSIBLE_MOVE_LABEL = 'coup possible';

/** What a screen reader adds after the square of the selected piece. */
export const SELECTED_LABEL = 'sélectionnée';

/** What a screen reader adds after the square of a king in check. */
export const CHECK_LABEL = 'en échec';

/** What separates the parts of a spoken name, such as `e2, pion blanc`. */
export const LABEL_SEPARATOR = ', ';

/**
 * The sentences of the announcement that screen readers read after each move, in French, as the
 * current page reads them. A `{name}` placeholder is replaced by its value.
 */
export const ANNOUNCEMENT_TEXTS = Object.freeze({
  lastMove: `Dernier coup${NBSP}: {piece} de {from} à {to}`,
  capture: 'prend {piece}',
  promotion: 'promu en {type}',
  turn: 'Aux {side} de jouer.',
  check: 'Les {side} sont en échec.',
  checkmate: 'Échec et mat, les {side} gagnent.',
  // Provisional, as the other texts of the resignation (deviation #368).
  resignation: 'Les {side} abandonnent, les {winner} gagnent.',
  stalemate: 'Pat, match nul.',
  draw: `Match nul${NBSP}: {reason}.`,
  // Provisional, until the designer settles the text read under review (deviation #385).
  reviewedMove: `Position après le coup {number} des {side}${NBSP}: {piece} de {from} à {to}`,
});

/** A `{name}` placeholder of the texts, whose first group is the name. */
export const PLACEHOLDER_PATTERN = /\{(\w+)\}/g;

/** What separates the parts of the sentence of a move, such as `prend pion noir`. */
export const MOVE_PART_SEPARATOR = ', ';

/** What ends the sentence of a move. */
export const SENTENCE_END = '.';

/** What separates the sentences of an announcement. */
export const SENTENCE_SEPARATOR = ' ';
