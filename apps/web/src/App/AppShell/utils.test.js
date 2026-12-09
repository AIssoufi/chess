import { describe, expect, it } from 'vitest';
import { isGameScreenPath } from './utils.js';

describe('isGameScreenPath', () => {
  it.each(['/partie/locale', '/partie/ordinateur'])('matches the game screen at %s', (pathname) => {
    expect(isGameScreenPath(pathname)).toBe(true);
  });

  it('matches a game screen with a slash at its end, or in capitals, as the router does', () => {
    expect(isGameScreenPath('/partie/locale/')).toBe(true);
    expect(isGameScreenPath('/PARTIE/LOCALE')).toBe(true);
  });

  it.each(['/', '/ordinateur', '/parametres', '/confidentialite', '/partie', '/introuvable'])(
    'does not match the screen at %s',
    (pathname) => {
      expect(isGameScreenPath(pathname)).toBe(false);
    }
  );

  it('does not match a path below a game screen', () => {
    expect(isGameScreenPath('/partie/locale/autre')).toBe(false);
  });

  it.each([undefined, null, '', 42, {}, ['/partie/locale']])(
    'does not match a path that is %j',
    (pathname) => {
      expect(isGameScreenPath(pathname)).toBe(false);
    }
  );
});
