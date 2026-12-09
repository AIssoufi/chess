import { describe, expect, it } from 'vitest';
import { getConfirmClassName } from './utils.js';

describe('getConfirmClassName', () => {
  it('gives the brass button by default, even without parameters', () => {
    expect(getConfirmClassName()).toBe('ec-btn ec-btn--primary');
    expect(getConfirmClassName({})).toBe('ec-btn ec-btn--primary');
  });

  it('gives the coral button to a destructive action', () => {
    expect(getConfirmClassName({ isDestructive: true })).toBe('ec-btn ec-btn--solid-danger');
  });

  it('makes the button taller in a sheet, brass or coral', () => {
    expect(getConfirmClassName({ isLarge: true })).toBe('ec-btn ec-btn--primary ec-btn--lg');
    expect(getConfirmClassName({ isDestructive: true, isLarge: true })).toBe(
      'ec-btn ec-btn--solid-danger ec-btn--lg'
    );
  });

  it('keeps the brass button for a missing flag', () => {
    expect(getConfirmClassName({ isDestructive: undefined, isLarge: undefined })).toBe(
      'ec-btn ec-btn--primary'
    );
  });
});
