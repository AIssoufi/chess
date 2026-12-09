import { describe, expect, it } from 'vitest';
import { ROUTE_PATHS } from '../../web/src/routes/constants.js';
import { APP_ROUTE_PATHS, PAGE_STATUSES } from '../src/pages/constants.js';
import { getPageStatus, isAppRoute, normalizeRoutePath } from '../src/pages/utils.js';

describe('APP_ROUTE_PATHS', () => {
  it('lists every route of the app, each in its canonical form', () => {
    expect(APP_ROUTE_PATHS).toEqual(Object.values(ROUTE_PATHS));
    for (const route of APP_ROUTE_PATHS) {
      expect(normalizeRoutePath(route)).toBe(route);
    }
  });
});

describe('normalizeRoutePath', () => {
  it.each([
    ['/', '/'],
    ['/parametres', '/parametres'],
    ['/parametres/', '/parametres'],
    ['/parametres///', '/parametres'],
    ['//', '/'],
    ['/Partie/Locale', '/partie/locale'],
    ['/p%61rametres', '/parametres'],
    ['/%C3%A9checs', '/échecs'],
  ])('writes %s as %s', (pathname, expected) => {
    expect(normalizeRoutePath(pathname)).toBe(expected);
  });

  it('keeps a malformed escape as it is, rather than throwing', () => {
    expect(normalizeRoutePath('/%E9checs')).toBe('/%e9checs');
    expect(normalizeRoutePath('/%')).toBe('/%');
  });

  it.each([[''], ['parametres'], [undefined], [null], [42], [{}]])(
    'gives null for %j, which is not a path',
    (pathname) => {
      expect(normalizeRoutePath(pathname)).toBeNull();
    }
  );
});

describe('isAppRoute', () => {
  it.each(Object.values(ROUTE_PATHS))('knows %s', (route) => {
    expect(isAppRoute(route)).toBe(true);
  });

  it.each([['/PARTIE/ORDINATEUR/'], ['/ordinateur/']])(
    'knows %s, whatever its case and its trailing slash',
    (pathname) => {
      expect(isAppRoute(pathname)).toBe(true);
    }
  );

  it.each([
    ['/salon'],
    ['/partie'],
    ['/partie/locale/revoir'],
    ['/parametres.html'],
    ['/index.html'],
    [''],
    [undefined],
    [null],
  ])('does not know %j', (pathname) => {
    expect(isAppRoute(pathname)).toBe(false);
  });
});

describe('getPageStatus', () => {
  it('gives 200 to a route of the app', () => {
    expect(getPageStatus(ROUTE_PATHS.localGame)).toBe(PAGE_STATUSES.found);
    expect(PAGE_STATUSES.found).toBe(200);
  });

  it('gives 404 to any other path, and to a value that is not a path', () => {
    expect(getPageStatus('/salon')).toBe(PAGE_STATUSES.notFound);
    expect(getPageStatus(undefined)).toBe(PAGE_STATUSES.notFound);
    expect(PAGE_STATUSES.notFound).toBe(404);
  });
});
