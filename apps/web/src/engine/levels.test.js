import { describe, expect, it } from 'vitest';
import { UCI_OPTIONS } from './constants.js';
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

describe('ENGINE_LEVELS', () => {
  it('sets the 8 levels of the computer', () => {
    expect(ENGINE_LEVELS).toHaveLength(LEVEL_COUNT);
  });

  it('weakens levels 1 to 4 with Skill Level and a capped depth that grows', () => {
    const lowLevels = ENGINE_LEVELS.slice(0, 4);
    const skills = lowLevels.map(({ options }) => options[UCI_OPTIONS.skillLevel]);
    const depths = lowLevels.map(({ depth }) => depth);

    for (const skill of skills) {
      expect(skill).toBeGreaterThanOrEqual(SKILL_LEVEL_RANGE.min);
      expect(skill).toBeLessThanOrEqual(SKILL_LEVEL_RANGE.max);
    }
    expect(skills).toEqual([...skills].sort((a, b) => a - b));
    expect(new Set(depths).size).toBe(depths.length);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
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
