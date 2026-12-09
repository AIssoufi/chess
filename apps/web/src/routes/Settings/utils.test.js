import { describe, expect, it } from 'vitest';
import { getCurrentSectionId, getNextChoiceIndex } from './utils.js';

/** The ids of the sections of the screen. */
const SECTION_IDS = Object.freeze(['apparence', 'jeu', 'animations']);

describe('getNextChoiceIndex', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowDown', 1, 2],
    ['ArrowRight', 2, 0],
    ['ArrowLeft', 2, 1],
    ['ArrowUp', 1, 0],
    ['ArrowLeft', 0, 2],
    ['Home', 2, 0],
    ['End', 0, 2],
  ])('moves %s from %i to %i in a group of three', (key, index, next) => {
    expect(getNextChoiceIndex({ key, index, count: 3 })).toBe(next);
  });

  it.each(['Enter', ' ', 'Tab', 'a', '', undefined, null, 'toString', 'constructor'])(
    'leaves the key %j to the page',
    (key) => {
      expect(getNextChoiceIndex({ key, index: 0, count: 3 })).toBeNull();
    }
  );

  it.each([-1, 3, 1.5, NaN, undefined, null])(
    'starts from the first choice for the position %j, out of the group',
    (index) => {
      expect(getNextChoiceIndex({ key: 'ArrowRight', index, count: 3 })).toBe(1);
      expect(getNextChoiceIndex({ key: 'ArrowLeft', index, count: 3 })).toBe(2);
    }
  );

  it('stays on the only choice of a group of one', () => {
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: 0, count: 1 })).toBe(0);
    expect(getNextChoiceIndex({ key: 'End', index: 0, count: 1 })).toBe(0);
  });

  it.each([0, -2, 2.5, NaN, undefined, '3'])('reaches nothing in a group of %j', (count) => {
    expect(getNextChoiceIndex({ key: 'Home', index: 0, count })).toBeNull();
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: 0, count })).toBeNull();
  });
});

describe('getCurrentSectionId', () => {
  it.each([
    ['#apparence', 'apparence'],
    ['#jeu', 'jeu'],
    ['#animations', 'animations'],
  ])('marks the section of the fragment %s', (hash, id) => {
    expect(getCurrentSectionId({ hash, sectionIds: SECTION_IDS })).toBe(id);
  });

  it.each(['', '#', '#compte', '#Jeu', '#%E0%A4%A', undefined, null, 42])(
    'marks the first section for the fragment %j',
    (hash) => {
      expect(getCurrentSectionId({ hash, sectionIds: SECTION_IDS })).toBe('apparence');
    }
  );

  it('decodes the fragment', () => {
    expect(getCurrentSectionId({ hash: '#r%C3%A9glages', sectionIds: ['réglages'] })).toBe(
      'réglages'
    );
  });

  it.each([[], undefined, null, 'jeu'])('marks nothing without sections: %j', (sectionIds) => {
    expect(getCurrentSectionId({ hash: '#jeu', sectionIds })).toBeNull();
  });
});
