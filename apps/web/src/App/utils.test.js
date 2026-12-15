import { describe, expect, it } from 'vitest';
import { createQueryClient } from './utils.js';

describe('createQueryClient', () => {
  it('creates a new client with an empty cache each time', () => {
    const first = createQueryClient();
    first.setQueryData(['account'], { pseudo: 'Issoufi' });

    const second = createQueryClient();

    expect(second).not.toBe(first);
    expect(second.getQueryData(['account'])).toBeUndefined();
  });

  it('never sends a failed request again by itself', () => {
    const { queries, mutations } = createQueryClient().getDefaultOptions();

    expect([queries.retry, mutations.retry]).toEqual([false, false]);
  });
});
