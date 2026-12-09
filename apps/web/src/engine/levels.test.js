import { describe, expect, it } from 'vitest';
import { ALL_MOVES_MULTI_PV, UCI_OPTIONS } from './constants.js';
import { ENGINE_LEVELS } from './levels.js';

/** The number of levels of the computer, as the "Ordinateur" artboard offers them. */
const LEVEL_COUNT = 8;

/** The levels that aim at an Elo, and that Elo, after ADR 0017. */
const ELO_LEVELS = Object.freeze([
  [5, 1600],
  [6, 1900],
  [7, 2200],
  [8, 2500],
]);

/** The think time of the first and of the last level, in milliseconds, after the artboard. */
const THINK_TIME_RANGE_MS = Object.freeze({ min: 300, max: 3000 });

/** The values that Stockfish accepts for `Skill Level`. */
const SKILL_LEVEL_RANGE = Object.freeze({ min: 0, max: 20 });

/** The values that Stockfish accepts for `MultiPV`. */
const MULTI_PV_RANGE = Object.freeze({ min: 1, max: ALL_MOVES_MULTI_PV });

/** The levels that use `Skill Level`, from 1 to 4. */
const SKILL_LEVELS = ENGINE_LEVELS.slice(0, 4);

describe('ENGINE_LEVELS', () => {
  it('sets the 8 levels of the computer', () => {
    expect(ENGINE_LEVELS).toHaveLength(LEVEL_COUNT);
  });

  it('weakens levels 1 to 4 with Skill Level, at a skill that never falls', () => {
    const skills = SKILL_LEVELS.map(({ options }) => options[UCI_OPTIONS.skillLevel]);

    for (const skill of skills) {
      expect(Number.isInteger(skill)).toBe(true);
      expect(skill).toBeGreaterThanOrEqual(SKILL_LEVEL_RANGE.min);
      expect(skill).toBeLessThanOrEqual(SKILL_LEVEL_RANGE.max);
    }
    expect(skills).toEqual([...skills].sort((a, b) => a - b));
  });

  it.each(SKILL_LEVELS.map((settings, index) => [index + 1, settings]))(
    'caps level %i at the depth where Stockfish picks the move of its skill',
    (_, { options, depth }) => {
      expect(depth).toBe(options[UCI_OPTIONS.skillLevel] + 1);
    }
  );

  it('lets level 1 choose among all its moves, and levels 1 to 4 among a valid number', () => {
    expect(ENGINE_LEVELS[0].options[UCI_OPTIONS.multiPv]).toBe(ALL_MOVES_MULTI_PV);
    for (const { options } of SKILL_LEVELS) {
      const multiPv = options[UCI_OPTIONS.multiPv] ?? MULTI_PV_RANGE.min;
      expect(Number.isInteger(multiPv)).toBe(true);
      expect(multiPv).toBeGreaterThanOrEqual(MULTI_PV_RANGE.min);
      expect(multiPv).toBeLessThanOrEqual(MULTI_PV_RANGE.max);
    }
  });

  it('gives levels 1 to 4 settings that differ from each other', () => {
    const settings = SKILL_LEVELS.map(({ options, depth }) => JSON.stringify({ options, depth }));

    expect(new Set(settings).size).toBe(SKILL_LEVELS.length);
  });

  it.each(ELO_LEVELS)('aims level %i at %i Elo, with no depth cap', (level, elo) => {
    expect(ENGINE_LEVELS[level - 1]).toEqual({
      options: { [UCI_OPTIONS.limitStrength]: true, [UCI_OPTIONS.elo]: elo },
      depth: null,
      thinkTimeMs: expect.any(Number),
    });
  });

  it('thinks longer at each level, from 0.3 s to 3 s', () => {
    const times = ENGINE_LEVELS.map(({ thinkTimeMs }) => thinkTimeMs);

    expect(times[0]).toBe(THINK_TIME_RANGE_MS.min);
    expect(times.at(-1)).toBe(THINK_TIME_RANGE_MS.max);
    for (let index = 1; index < times.length; index += 1) {
      expect(times[index]).toBeGreaterThan(times[index - 1]);
    }
  });

  it('cannot be changed', () => {
    expect(Object.isFrozen(ENGINE_LEVELS)).toBe(true);
    for (const level of ENGINE_LEVELS) {
      expect(Object.isFrozen(level)).toBe(true);
      expect(Object.isFrozen(level.options)).toBe(true);
    }
  });
});
