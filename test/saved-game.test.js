import { describe, it, expect, beforeEach } from 'vitest';
import { Chessboard, loadFen, toFen } from '@chess/rules';
import { SAVED_GAME_VERSION } from '../app/js/saved-game/constants.js';
import { parseSavedGame, replayMoves, serializeSavedGame } from '../app/js/saved-game/utils.js';

/** 1. e4 d5 2. exd5 Qxd5 3. Nc3: a capture on each side, black to move. */
const SCANDINAVIAN_MOVES = Object.freeze(['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3']);

/** The fool's mate: black mates on its second move. */
const FOOLS_MATE_MOVES = Object.freeze(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

/** A pawn of white on a7 that promotes on the empty a8, with the king of black on e8. */
const PROMOTION_FEN = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';

/** Both kings may castle on both sides. */
const CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

/**
 * Builds a game at its starting position.
 *
 * @returns {Chessboard} The game.
 */
function newGame() {
  const game = new Chessboard();
  game.initialize();
  return game;
}

describe('serializeSavedGame', () => {
  it('writes the version of the format and the moves in UCI', () => {
    expect(serializeSavedGame(['e2e4', 'e7e5'])).toBe('{"version":1,"moves":["e2e4","e7e5"]}');
  });

  it('writes a game without moves', () => {
    expect(serializeSavedGame([])).toBe('{"version":1,"moves":[]}');
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['a string', 'e2e4'],
    ['an object', { moves: ['e2e4'] }],
    ['a list that holds a number', ['e2e4', 42]],
    ['a list that holds null', [null]],
  ])('writes %s as a game without moves', (_, moves) => {
    expect(serializeSavedGame(moves)).toBe('{"version":1,"moves":[]}');
  });

  it('gives a text that parseSavedGame reads back', () => {
    expect(parseSavedGame(serializeSavedGame(SCANDINAVIAN_MOVES))).toEqual(SCANDINAVIAN_MOVES);
  });
});

describe('parseSavedGame', () => {
  it('reads the moves of a saved game', () => {
    expect(parseSavedGame('{"version":1,"moves":["e2e4","e7e5"]}')).toEqual(['e2e4', 'e7e5']);
  });

  it('reads a game without moves', () => {
    expect(parseSavedGame('{"version":1,"moves":[]}')).toEqual([]);
  });

  it('ignores the other fields of the saved game', () => {
    expect(parseSavedGame('{"version":1,"moves":["e2e4"],"date":"2026-12-08"}')).toEqual(['e2e4']);
  });

  it('leaves the legality of the moves to replayMoves', () => {
    expect(parseSavedGame('{"version":1,"moves":["e2e5","zz"]}')).toEqual(['e2e5', 'zz']);
  });

  it.each([
    ['nothing kept', null],
    ['undefined', undefined],
    ['a number', 1],
    ['an object', { version: 1, moves: [] }],
    ['an empty text', ''],
    ['a text that is not JSON', 'e2e4'],
    ['a cut JSON text', '{"version":1,"moves":["e2e4"'],
    ['JSON null', 'null'],
    ['a JSON number', '42'],
    ['a JSON list', '["e2e4"]'],
    ['no version', '{"moves":["e2e4"]}'],
    ['the previous version', `{"version":${SAVED_GAME_VERSION - 1},"moves":["e2e4"]}`],
    ['the next version', `{"version":${SAVED_GAME_VERSION + 1},"moves":["e2e4"]}`],
    ['the version as a string', '{"version":"1","moves":["e2e4"]}'],
    ['no moves', '{"version":1}'],
    ['moves as a string', '{"version":1,"moves":"e2e4"}'],
    ['moves as an object', '{"version":1,"moves":{"0":"e2e4"}}'],
    ['a move that is a number', '{"version":1,"moves":["e2e4",42]}'],
    ['a move that is null', '{"version":1,"moves":[null]}'],
  ])('returns null for %s', (_, text) => {
    expect(parseSavedGame(text)).toBeNull();
  });
});

describe('replayMoves', () => {
  let game;

  beforeEach(() => {
    game = newGame();
  });

  it('plays the moves and writes their notation, captures included', () => {
    const replay = replayMoves({ game, moves: SCANDINAVIAN_MOVES });

    expect(replay.notations).toEqual(['e4', 'd5', 'exd5', 'Dxd5', 'Cc3']);
    expect(game.getPiece('d5')).toMatchObject({ type: 'queen', color: 'black' });
    expect(game.captures.white).toMatchObject([{ type: 'pawn', color: 'black' }]);
    expect(game.captures.black).toMatchObject([{ type: 'pawn', color: 'white' }]);
    expect(game.currentColor).toBe('black');
  });

  it('returns a copy of the moves and the last move as Chessboard#move returns it', () => {
    const moves = [...SCANDINAVIAN_MOVES];

    const replay = replayMoves({ game, moves });

    expect(replay.moves).toEqual(SCANDINAVIAN_MOVES);
    expect(replay.moves).not.toBe(moves);
    expect(replay.lastMove).toMatchObject({
      from: 'b1',
      to: 'c3',
      piece: { type: 'knight', color: 'white' },
      captured: null,
      promotion: false,
    });
  });

  it('gives the same position as the moves played one by one', () => {
    const playedGame = newGame();
    for (const move of SCANDINAVIAN_MOVES) {
      playedGame.move({ from: move.slice(0, 2), to: move.slice(2, 4) });
    }

    replayMoves({ game, moves: SCANDINAVIAN_MOVES });

    expect(toFen(game)).toBe(toFen(playedGame));
  });

  it('returns no move and no notation for a game without moves', () => {
    expect(replayMoves({ game, moves: [] })).toEqual({ moves: [], notations: [], lastMove: null });
    expect(toFen(game)).toBe(toFen(newGame()));
  });

  it('promotes to the piece of the letter, with a boolean promotion as the page keeps it', () => {
    game = loadFen(PROMOTION_FEN);

    const replay = replayMoves({ game, moves: ['a7a8n'] });

    expect(game.getPiece('a8')).toMatchObject({ type: 'knight', color: 'white' });
    expect(replay.notations).toEqual(['a8=C']);
    expect(replay.lastMove.promotion).toBe(true);
    expect(game.promotionSquare).toBeNull();
    expect(game.currentColor).toBe('black');
  });

  it('writes the check given by a promoted piece', () => {
    game = loadFen(PROMOTION_FEN);

    expect(replayMoves({ game, moves: ['a7a8q'] }).notations).toEqual(['a8=D+']);
  });

  it('writes the castling on both sides', () => {
    game = loadFen(CASTLING_FEN);

    expect(replayMoves({ game, moves: ['e1g1', 'e8c8'] }).notations).toEqual(['O-O', 'O-O-O']);
    expect(game.getPiece('f1')).toMatchObject({ type: 'rook', color: 'white' });
    expect(game.getPiece('d8')).toMatchObject({ type: 'rook', color: 'black' });
  });

  it('writes an en passant capture and takes the pawn', () => {
    const replay = replayMoves({ game, moves: ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'] });

    expect(replay.notations.at(-1)).toBe('exd6');
    expect(game.getPiece('d5')).toBeNull();
  });

  it('tells apart two knights that can reach the same square', () => {
    const replay = replayMoves({ game, moves: ['g1f3', 'a7a6', 'd2d3', 'a6a5', 'b1d2'] });

    expect(replay.notations.at(-1)).toBe('Cbd2');
  });

  it('writes the checkmate that ends the game', () => {
    const replay = replayMoves({ game, moves: FOOLS_MATE_MOVES });

    expect(replay.notations).toEqual(['f3', 'e5', 'g4', 'Dh4#']);
    expect(game.isOver).toBe(true);
  });

  it.each([
    ['a move that is not UCI', ['e2-e4']],
    ['an uppercase move', ['E2E4']],
    ['a move that is not a string', [42]],
    ['a move that is null', [null]],
    ['an empty move', ['']],
    ['an illegal move', ['e2e5']],
    ['a move of the side not to move', ['e7e5']],
    ['a letter on a move without promotion', ['e2e4q']],
  ])('returns null for %s', (_, moves) => {
    expect(replayMoves({ game, moves })).toBeNull();
  });

  it('returns null for a promotion without its letter, and leaves no promotion pending', () => {
    game = loadFen(PROMOTION_FEN);

    expect(replayMoves({ game, moves: ['a7a8'] })).toBeNull();
    expect(game.promotionSquare).toBeNull();
    expect(game.getPiece('a7')).toMatchObject({ type: 'pawn', color: 'white' });
  });

  it('returns null for a move after the end of the game', () => {
    expect(replayMoves({ game, moves: [...FOOLS_MATE_MOVES, 'a2a3'] })).toBeNull();
  });

  it('returns null for an illegal move after legal ones, which the game keeps', () => {
    expect(replayMoves({ game, moves: ['e2e4', 'e2e4'] })).toBeNull();
    expect(game.getPiece('e4')).toMatchObject({ type: 'pawn', color: 'white' });
  });

  it.each([
    ['no params', undefined],
    ['null params', null],
    ['no game', { moves: ['e2e4'] }],
    ['a game that is not a Chessboard', { game: { board: new Map() }, moves: [] }],
  ])('returns null for %s', (_, params) => {
    expect(replayMoves(params)).toBeNull();
  });

  it.each([
    ['no moves', undefined],
    ['null moves', null],
    ['moves as a string', 'e2e4'],
    ['moves as an object', { 0: 'e2e4' }],
  ])('returns null for %s, and leaves the game unchanged', (_, moves) => {
    expect(replayMoves({ game, moves })).toBeNull();
    expect(toFen(game)).toBe(toFen(newGame()));
  });
});
