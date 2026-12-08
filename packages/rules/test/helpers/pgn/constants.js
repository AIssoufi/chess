/**
 * The reference games and positions of the PGN tests: the writer compares its output with them,
 * and the reader reads that output back.
 */

/**
 * The Opera Game, Morphy against the Duke of Brunswick and Count Isouard, Paris 1858: its moves
 * in UCI, then its tags and its movetext as they are published.
 */
export const OPERA_GAME = Object.freeze({
  // prettier-ignore
  moves: [
    'e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'c8g4', 'd4e5', 'g4f3', 'd1f3', 'd6e5', 'f1c4',
    'g8f6', 'f3b3', 'd8e7', 'b1c3', 'c7c6', 'c1g5', 'b7b5', 'c3b5', 'c6b5', 'c4b5', 'b8d7',
    'e1c1', 'a8d8', 'd1d7', 'd8d7', 'h1d1', 'e7e6', 'b5d7', 'f6d7', 'b3b8', 'd7b8', 'd1d8',
  ],
  tags: {
    event: 'Paris',
    site: 'Paris FRA',
    date: '1858.??.??',
    round: '?',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
  },
  publishedTags: [
    '[Event "Paris"]',
    '[Site "Paris FRA"]',
    '[Date "1858.??.??"]',
    '[Round "?"]',
    '[White "Paul Morphy"]',
    '[Black "Duke Karl / Count Isouard"]',
    '[Result "1-0"]',
  ],
  publishedMovetext:
    '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 ' +
    '9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 ' +
    '15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
});

/**
 * The Immortal Game, Anderssen against Kieseritzky, London 1851: its moves in UCI, then its
 * published movetext, long enough for four lines.
 */
export const IMMORTAL_GAME = Object.freeze({
  // prettier-ignore
  moves: [
    'e2e4', 'e7e5', 'f2f4', 'e5f4', 'f1c4', 'd8h4', 'e1f1', 'b7b5', 'c4b5', 'g8f6', 'g1f3',
    'h4h6', 'd2d3', 'f6h5', 'f3h4', 'h6g5', 'h4f5', 'c7c6', 'g2g4', 'h5f6', 'h1g1', 'c6b5',
    'h2h4', 'g5g6', 'h4h5', 'g6g5', 'd1f3', 'f6g8', 'c1f4', 'g5f6', 'b1c3', 'f8c5', 'c3d5',
    'f6b2', 'f4d6', 'c5g1', 'e4e5', 'b2a1', 'f1e2', 'b8a6', 'f5g7', 'e8d8', 'f3f6', 'g8f6',
    'd6e7',
  ],
  publishedMovetext:
    '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 ' +
    '9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 ' +
    '16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 ' +
    '22. Qf6+ Nxf6 23. Be7# 1-0',
});

/** Fool's mate: black mates on the second move. */
export const FOOLS_MATE = Object.freeze(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

/** The position after the first move of white, black to move, from which the game starts. */
export const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

/** A position where white promotes on e8, without check. */
export const PROMOTION_FEN = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';
