import { STARTING_FEN } from '../../../src/fen/constants.js';

/**
 * The reference positions of https://www.chessprogramming.org/Perft_Results, with their leaf node
 * counts from depth 1. Each depth stops where the run stays near a second in total.
 */
export const PERFT_POSITIONS = Object.freeze([
  {
    name: 'the starting position',
    fen: STARTING_FEN,
    nodeCounts: [20, 400, 8902],
  },
  {
    name: 'Kiwipete',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -',
    nodeCounts: [48, 2039],
  },
  {
    name: 'position 3',
    fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -',
    nodeCounts: [14, 191, 2812],
  },
  {
    name: 'position 4',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    nodeCounts: [6, 264],
  },
  {
    name: 'position 5',
    fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
    nodeCounts: [44, 1486],
  },
]);
