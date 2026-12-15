import { describe, expect, it } from 'vitest';
import { readTab, withTab } from './tabs.js';

describe('readTab', () => {
  it('reads the sign-up', () => {
    expect(readTab(new URLSearchParams('onglet=inscription'))).toBe('inscription');
  });

  it.each([[''], ['onglet=connexion'], ['onglet=INSCRIPTION'], ['onglet=profil'], ['onglet=']])(
    'reads the sign-in for %j',
    (search) => {
      expect(readTab(new URLSearchParams(search))).toBe('connexion');
    }
  );

  it('reads the sign-in without parameters', () => {
    expect(readTab(null)).toBe('connexion');
    expect(readTab(undefined)).toBe('connexion');
  });
});

describe('withTab', () => {
  it('names the sign-up, and keeps the other parameters', () => {
    const params = withTab({ searchParams: new URLSearchParams('token=abc'), tab: 'inscription' });

    expect(params.toString()).toBe('token=abc&onglet=inscription');
  });

  it.each([['connexion'], ['profil'], [undefined]])('leaves out the tab %j', (tab) => {
    const searchParams = new URLSearchParams('onglet=inscription&x=1');

    expect(withTab({ searchParams, tab }).toString()).toBe('x=1');
    expect(searchParams.toString()).toBe('onglet=inscription&x=1');
  });
});
