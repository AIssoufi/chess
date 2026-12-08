import { describe, expect, it } from 'vitest';
import { getFocusableChoiceIndex, getNextChoiceIndex } from './utils.js';

/** The number of options of the groups of these tests, as many as the time controls. */
const COUNT = 5;

describe('getFocusableChoiceIndex', () => {
  it.each([
    ['the first option', 0, 0],
    ['an option in the middle', 2, 2],
    ['the last option', COUNT - 1, COUNT - 1],
  ])('keeps %s', (_case, index, expected) => {
    expect(getFocusableChoiceIndex({ index, count: COUNT })).toBe(expected);
  });

  it.each([
    ['an index past the last option', COUNT],
    ['a negative index', -1],
    ['a fractional index', 1.5],
    ['NaN', Number.NaN],
    ['an index as a string', '2'],
    ['a missing index', undefined],
    ['null', null],
  ])('falls back to the first option for %s', (_case, index) => {
    expect(getFocusableChoiceIndex({ index, count: COUNT })).toBe(0);
  });

  it.each([
    ['no params', undefined],
    ['null params', null],
  ])('falls back to the first option for %s', (_case, params) => {
    expect(getFocusableChoiceIndex(params)).toBe(0);
  });
});

describe('getNextChoiceIndex', () => {
  it.each(['ArrowRight', 'ArrowDown'])('chooses the next option with %s', (key) => {
    expect(getNextChoiceIndex({ key, index: 1, count: COUNT })).toBe(2);
  });

  it.each(['ArrowLeft', 'ArrowUp'])('chooses the previous option with %s', (key) => {
    expect(getNextChoiceIndex({ key, index: 1, count: COUNT })).toBe(0);
  });

  it('goes round from the last option to the first one', () => {
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: COUNT - 1, count: COUNT })).toBe(0);
  });

  it('goes round from the first option to the last one', () => {
    expect(getNextChoiceIndex({ key: 'ArrowLeft', index: 0, count: COUNT })).toBe(COUNT - 1);
  });

  it('chooses the first option with Home and the last one with End', () => {
    expect(getNextChoiceIndex({ key: 'Home', index: 3, count: COUNT })).toBe(0);
    expect(getNextChoiceIndex({ key: 'End', index: 1, count: COUNT })).toBe(COUNT - 1);
  });

  it('stays on the only option of a group of one', () => {
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: 0, count: 1 })).toBe(0);
    expect(getNextChoiceIndex({ key: 'ArrowLeft', index: 0, count: 1 })).toBe(0);
  });

  it('moves from the first option when no option is chosen', () => {
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: COUNT, count: COUNT })).toBe(1);
  });

  it.each([
    ['a letter', 'a'],
    ['Tab', 'Tab'],
    ['Enter', 'Enter'],
    ['an empty key', ''],
    ['a missing key', undefined],
    ['a key in lower case', 'arrowright'],
  ])('chooses nothing for %s', (_case, key) => {
    expect(getNextChoiceIndex({ key, index: 1, count: COUNT })).toBeNull();
  });

  it.each([
    ['no options', 0],
    ['a negative count', -1],
    ['a fractional count', 2.5],
    ['NaN', Number.NaN],
    ['a count as a string', '5'],
    ['a missing count', undefined],
  ])('chooses nothing in a group with %s', (_case, count) => {
    expect(getNextChoiceIndex({ key: 'ArrowRight', index: 0, count })).toBeNull();
  });

  it.each([
    ['no params', undefined],
    ['null params', null],
  ])('chooses nothing for %s', (_case, params) => {
    expect(getNextChoiceIndex(params)).toBeNull();
  });
});
