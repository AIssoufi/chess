import { describe, expect, it } from 'vitest';
import { getActionClassName, isRoutePath } from './utils.js';

describe('getActionClassName', () => {
  it('gives a large primary button', () => {
    expect(getActionClassName({ variant: 'primary', size: 'large' })).toBe(
      'ec-btn ec-btn--primary ec-btn--lg'
    );
  });

  it('gives a secondary button of the default height', () => {
    expect(getActionClassName({ variant: 'secondary', size: 'medium' })).toBe(
      'ec-btn ec-btn--secondary'
    );
  });

  it('adds the classes of the caller, trimmed, after those of the design system', () => {
    expect(getActionClassName({ variant: 'primary', className: ' home-mode__action ' })).toBe(
      'ec-btn ec-btn--primary home-mode__action'
    );
  });

  it.each([
    ['no params', undefined],
    ['null params', null],
    ['empty params', {}],
  ])('gives a secondary button of the default height for %s', (_case, params) => {
    expect(getActionClassName(params)).toBe('ec-btn ec-btn--secondary');
  });

  it.each([
    ['an unknown variant', 'danger'],
    ['a variant in capitals', 'PRIMARY'],
    ['null', null],
    ['a number', 1],
  ])('falls back to the secondary variant for %s', (_case, variant) => {
    expect(getActionClassName({ variant })).toBe('ec-btn ec-btn--secondary');
  });

  it.each([
    ['an unknown size', 'huge'],
    ['the class of the size', 'lg'],
    ['null', null],
    ['a boolean', true],
  ])('keeps the default height for %s', (_case, size) => {
    expect(getActionClassName({ variant: 'primary', size })).toBe('ec-btn ec-btn--primary');
  });

  it.each([
    ['an empty class', ''],
    ['a blank class', '   '],
    ['null', null],
    ['a number', 3],
    ['an array', ['home-mode__action']],
  ])('adds no class for %s', (_case, className) => {
    expect(getActionClassName({ variant: 'primary', className })).toBe('ec-btn ec-btn--primary');
  });
});

describe('isRoutePath', () => {
  it.each(['/', '/partie/locale', '/ordinateur'])('accepts the path %s', (to) => {
    expect(isRoutePath(to)).toBe(true);
  });

  it.each([
    ['a missing path', undefined],
    ['null', null],
    ['an empty string', ''],
    ['a relative path', 'partie/locale'],
    ['an address of another site', 'https://example.com/'],
    ['a number', 1],
    ['an object', { pathname: '/' }],
  ])('refuses %s', (_case, to) => {
    expect(isRoutePath(to)).toBe(false);
  });
});
