import { describe, expect, it } from 'vitest';
import { getSubPage } from './utils.js';

describe('getSubPage', () => {
  it.each(['/profil/historique', '/profil/historique/', '/PROFIL/HISTORIQUE'])(
    'finds the history at %s',
    (pathname) => {
      expect(getSubPage(pathname)).toEqual({
        path: '/profil/historique',
        title: 'Historique',
        backPath: '/',
      });
    }
  );

  it.each(['/', '/profil', '/parametres', '/profil/historique/1', '/partie/locale', ''])(
    'finds none at %s',
    (pathname) => {
      expect(getSubPage(pathname)).toBeNull();
    }
  );

  it.each([[undefined], [null], [42], [{}], [['/profil/historique']]])(
    'finds none for %o, which is not a path',
    (pathname) => {
      expect(getSubPage(pathname)).toBeNull();
    }
  );
});
