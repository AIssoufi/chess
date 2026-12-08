/**
 * The public API of `@chess/rules`: the board model and the values and helpers that the page and
 * its tests read, the SAN writer of the move lists and of the PGN, the SAN reader, and the FEN,
 * UCI and PGN functions that the engine and the server of the redesign will call. Everything else
 * of the package stays internal, so a module can move inside it without breaking a caller.
 */

export { default as Chessboard } from './Chessboard.js';

export { default as bishop } from './pieces/bishop.js';
export { default as king } from './pieces/king.js';
export { default as knight } from './pieces/knight.js';
export { default as pawn } from './pieces/pawn.js';
export { default as queen } from './pieces/queen.js';
export { default as rook } from './pieces/rook.js';

export { COLORS } from './colors/constants.js';
export { getOpponent, isColor } from './colors/utils.js';

export { DRAW_REASONS, FIFTY_MOVE_RULE_HALF_MOVES } from './draws/constants.js';

export { STARTING_FEN } from './fen/constants.js';
export { loadFen, toFen } from './fen/utils.js';

export { PROMOTION_PIECE_TYPES, SPECIAL_MOVES } from './moves/constants.js';
export { isOpponentPiece, isPromotionMove } from './moves/utils.js';

export { PGN_RESULTS, PGN_TERMINATIONS } from './pgn/constants.js';
export { parsePgn } from './pgn/reader.js';
export { toPgn } from './pgn/utils.js';

export { SAN_LANGUAGES } from './san/constants.js';
export { parseSan } from './san/reader/utils.js';
export { getRivalSquares, toSan } from './san/utils.js';

export { BOARD_FILES, BOARD_SIZE, FIRST_RANK, SQUARE_PATTERN } from './squares/constants.js';
export { isSquare } from './squares/utils.js';

export { parseUci, playUci, toUci } from './uci/utils.js';
