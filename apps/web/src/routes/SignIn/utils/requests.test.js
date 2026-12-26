import { describe, expect, it } from 'vitest';
import { isFormSending } from './requests.js';

describe('isFormSending', () => {
  it.each([
    ['before the first request', { isPending: false, isSuccess: false }, false],
    ['while the request waits', { isPending: true, isSuccess: false }, true],
    ['once it succeeded, until the form leaves', { isPending: false, isSuccess: true }, true],
    ['after a refusal', { isPending: false, isSuccess: false, isError: true }, false],
    ['for an empty mutation', {}, false],
    ['without a mutation', undefined, false],
  ])('answers %s', (_case, mutation, expected) => {
    expect(isFormSending(mutation)).toBe(expected);
  });
});
