import { describe, expect, it } from 'vitest';
import { PLAY_MODES } from './constants.js';
import { resumeComputerGame } from './utils.js';

describe('resumeComputerGame', () => {
  it('changes the path of the game against the computer alone', () => {
    const [local, computer] = PLAY_MODES;

    expect(resumeComputerGame(local)).toBe(local);
    expect(resumeComputerGame(computer)).toEqual({
      ...computer,
      action: { ...computer.action, to: '/partie/ordinateur' },
    });
    expect(computer.action.to).toBe('/ordinateur');
  });
});
