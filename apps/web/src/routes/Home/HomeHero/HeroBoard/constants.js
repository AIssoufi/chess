/**
 * The position of the board of the hero, after 1. e4 e5 2. Cf3 with black to move, as the "Accueil"
 * artboards draw it (docs/design/mockup/Main.dc.html).
 */
export const HERO_FEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';

/** The squares of the last move of that position, which the board highlights. */
export const HERO_LAST_MOVE = Object.freeze(['g1', 'f3']);

/**
 * What a screen reader says of the board of the hero, which is a picture: the mockup gives it no
 * action, and its squares are not buttons. The side to move is left out, since the card over the
 * board says it (#303).
 */
export const HERO_BOARD_LABEL = 'Échiquier, position après 1. e4 e5 2. Cf3';

/**
 * The period of the colors of the squares: a square is light when the index of its file, from 0,
 * and its rank add up to an even number.
 */
export const SQUARE_COLOR_PERIOD = 2;
