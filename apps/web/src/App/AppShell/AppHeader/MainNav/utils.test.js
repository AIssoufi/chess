import { describe, expect, it } from 'vitest';
import { NAV_ITEMS } from './constants.js';
import { getNavLinkCurrent } from './utils.js';

/** An entry whose section holds two screens besides its own. */
const ITEM = Object.freeze({
  label: 'Jouer',
  path: '/',
  sectionPaths: Object.freeze(['/', '/ordinateur', '/partie/locale']),
});

describe('getNavLinkCurrent', () => {
  it('marks the link of the screen shown as the current page', () => {
    expect(getNavLinkCurrent({ item: ITEM, pathname: '/' })).toBe('page');
  });

  it.each(['/ordinateur', '/partie/locale', '/partie/locale/', '/Ordinateur'])(
    'marks the link as the current section on %s, another screen of its section',
    (pathname) => {
      expect(getNavLinkCurrent({ item: ITEM, pathname })).toBe('true');
    }
  );

  it.each([
    ['a screen outside its section', '/salon'],
    ['the parent of a screen of its section', '/partie'],
    ['a path below a screen of its section', '/partie/locale/1'],
    ['a misspelt path', '/ordinateurs'],
    ['an empty segment', '//ordinateur'],
    ['an empty path', ''],
  ])('leaves the link alone on %s', (_case, pathname) => {
    expect(getNavLinkCurrent({ item: ITEM, pathname })).toBeUndefined();
  });

  it('marks the link of its own screen as the current page, even outside its section', () => {
    const item = { label: 'Salon', path: '/salon', sectionPaths: [] };

    expect(getNavLinkCurrent({ item, pathname: '/salon' })).toBe('page');
  });

  it.each([undefined, null, 'none', {}])(
    'marks only the screen of the link for the section %j, which is not a list',
    (sectionPaths) => {
      const item = { label: 'Jouer', path: '/', sectionPaths };

      expect(getNavLinkCurrent({ item, pathname: '/' })).toBe('page');
      expect(getNavLinkCurrent({ item, pathname: '/ordinateur' })).toBeUndefined();
    }
  );

  it.each([undefined, null, 42, ['/'], {}])('leaves the link alone for the path %j', (pathname) => {
    expect(getNavLinkCurrent({ item: ITEM, pathname })).toBeUndefined();
  });

  it.each([undefined, null, {}, { path: 42 }])('leaves the link alone for the entry %j', (item) => {
    expect(getNavLinkCurrent({ item, pathname: '/' })).toBeUndefined();
  });

  it('leaves the link alone when called without parameters', () => {
    expect(getNavLinkCurrent()).toBeUndefined();
  });

  it.each(['/', '/ordinateur', '/partie/locale', '/partie/ordinateur'])(
    'makes « Jouer » current on %s, as the artboards of that screen draw it',
    (pathname) => {
      const [play] = NAV_ITEMS;

      expect(getNavLinkCurrent({ item: play, pathname })).not.toBeUndefined();
    }
  );
});
