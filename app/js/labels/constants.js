import { DRAW_REASONS } from '../draws/constants.js';
import { SPECIAL_MOVES } from '../moves/constants.js';

/** The name of each color shown to the players, in French. */
export const COLOR_LABELS = Object.freeze({
  white: 'blanche',
  black: 'noire',
});

/** The reason of each draw shown to the players, such as in `Match nul : …`, in French. */
export const DRAW_REASON_LABELS = Object.freeze({
  [DRAW_REASONS.insufficientMaterial]: 'matériel insuffisant pour mater',
  [DRAW_REASONS.fiftyMoveRule]: 'cinquante coups sans prise ni mouvement de pion',
  [DRAW_REASONS.threefoldRepetition]: 'position répétée trois fois',
});

/** The name of each special move, in French, that the status announces to screen readers. */
export const SPECIAL_MOVE_LABELS = Object.freeze({
  [SPECIAL_MOVES.kingsideCastling]: 'petit-roque',
  [SPECIAL_MOVES.queensideCastling]: 'grand-roque',
  [SPECIAL_MOVES.enPassant]: 'en-passant',
});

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

/** What a screen reader says for a square that holds no piece. */
export const EMPTY_SQUARE_LABEL = 'vide';

/** What a screen reader adds after a square that the selected piece can move to. */
export const POSSIBLE_MOVE_LABEL = 'coup possible';

/** What a screen reader adds after the square of a king in check. */
export const CHECK_LABEL = 'en échec';

/** What the panel of the player to move shows by its name, a cue that needs no color. */
export const CURRENT_PLAYER_LABEL = 'À vous de jouer';

/** What separates the parts of a square's name, such as `e2, pion blanc`. */
export const LABEL_SEPARATOR = ', ';
