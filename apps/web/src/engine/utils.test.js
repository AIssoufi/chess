import { describe, expect, it } from 'vitest';
import { ENGINE_LEVELS } from './levels.js';
import {
  buildGoCommand,
  buildOptionCommands,
  buildPositionCommand,
  getEngineLevel,
  readBestMove,
} from './utils.js';

describe('getEngineLevel', () => {
  it('gives the first and the last level', () => {
    expect(getEngineLevel(1)).toBe(ENGINE_LEVELS[0]);
    expect(getEngineLevel(8)).toBe(ENGINE_LEVELS[7]);
  });

  it.each([
    ['zero', 0],
    ['the level after the last one', 9],
    ['a negative level', -1],
    ['a fractional level', 2.5],
    ['NaN', Number.NaN],
    ['a level as a string', '4'],
    ['undefined', undefined],
    ['null', null],
  ])('gives no level for %s', (_case, level) => {
    expect(getEngineLevel(level)).toBeNull();
  });
});

describe('buildOptionCommands', () => {
  it('writes one command per option, in order', () => {
    expect(buildOptionCommands({ UCI_LimitStrength: true, UCI_Elo: 1600 })).toEqual([
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 1600',
    ]);
  });

  it('keeps the spaces of a name', () => {
    expect(buildOptionCommands({ 'Skill Level': 0 })).toEqual([
      'setoption name Skill Level value 0',
    ]);
  });

  it('writes nothing without options', () => {
    expect(buildOptionCommands({})).toEqual([]);
  });
});

describe('buildPositionCommand', () => {
  it('hands the starting position before the first move', () => {
    expect(buildPositionCommand([])).toBe('position startpos');
  });

  it('hands the moves played since', () => {
    expect(buildPositionCommand(['e2e4'])).toBe('position startpos moves e2e4');
    expect(buildPositionCommand(['e2e4', 'e7e5', 'g1f3'])).toBe(
      'position startpos moves e2e4 e7e5 g1f3'
    );
  });

  it('keeps the piece of a promotion', () => {
    expect(buildPositionCommand(['b7a8q'])).toBe('position startpos moves b7a8q');
  });
});

describe('buildGoCommand', () => {
  it('caps the depth and the time of a search', () => {
    expect(buildGoCommand({ depth: 1, thinkTimeMs: 300 })).toBe('go depth 1 movetime 300');
  });

  it('caps the time alone without a depth', () => {
    expect(buildGoCommand({ depth: null, thinkTimeMs: 3000 })).toBe('go movetime 3000');
  });
});

describe('readBestMove', () => {
  it.each([
    ['a move', 'bestmove e2e4', 'e2e4'],
    ['a move and its ponder', 'bestmove g1f3 ponder d7d5', 'g1f3'],
    ['a promotion', 'bestmove b7a8q', 'b7a8q'],
    ['spaces after the keyword', 'bestmove   e7e5', 'e7e5'],
  ])('reads %s', (_case, message, uci) => {
    expect(readBestMove(message)).toEqual({ uci });
  });

  it('reads no move in a position without one', () => {
    expect(readBestMove('bestmove (none)')).toEqual({ uci: null });
  });

  it.each([
    ['an info line', 'info depth 10 seldepth 12 score cp 25 pv e2e4'],
    ['the answer to uci', 'uciok'],
    ['the answer to isready', 'readyok'],
    ['an empty line', ''],
    ['bestmove without a move', 'bestmove'],
    ['bestmove inside a line', 'info string bestmove e2e4'],
    ['bestmove in upper case', 'BESTMOVE e2e4'],
  ])('reads nothing in %s', (_case, message) => {
    expect(readBestMove(message)).toBeNull();
  });

  it.each([
    ['the progress of a download', { percent: 0.5 }],
    ['a number', 1],
    ['undefined', undefined],
    ['null', null],
  ])('reads nothing in %s, which is not a line', (_case, message) => {
    expect(readBestMove(message)).toBeNull();
  });
});
