import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RATE_LIMIT_ROW_LIFETIME_MS } from '../../src/auth/constants.js';
import {
  createRateLimitStorage,
  hashRateLimitKey,
  pruneRateLimits,
} from '../../src/auth/rateLimitStorage.js';
import worker from '../../src/index.js';
import { CLIENT_IP, resetAccounts } from '../helpers/accounts.js';

/** The secret that keys the hashes of the tests. */
const SECRET = 'a-secret-of-the-rate-limit';

/** A key that Better Auth counts: an IP address and a route. */
const KEY = `${CLIENT_IP}|/sign-in/email`;

/** The rule of the sign-in: 5 requests in 15 minutes. */
const RULE = Object.freeze({ window: 15 * 60, max: 5 });

/** The time of the first request of the tests, in ms. */
const START_MS = Date.parse('2026-12-09T10:00:00.000Z');

/** A hash of HMAC-SHA-256, in hexadecimal. */
const HASH_PATTERN = /^[0-9a-f]{64}$/;

const storage = createRateLimitStorage({ db: env.DB, secret: SECRET });

/**
 * Counts a request at a given time.
 *
 * @param {object} params
 * @param {number} [params.at] The time of the request, in ms.
 * @param {string} [params.key] The key that Better Auth counts.
 * @param {{ window: number, max: number }} [params.rule] The rule of the route.
 * @returns {Promise<{ allowed: boolean, retryAfter: number | null }>} The decision.
 */
function consumeAt({ at = START_MS, key = KEY, rule = RULE } = {}) {
  vi.spyOn(Date, 'now').mockReturnValue(at);
  return storage.consume(key, rule);
}

/**
 * Reads the counts of the rate limit kept in the database.
 *
 * @returns {Promise<{ key: string, count: number, lastRequest: number }[]>} The rows.
 */
async function readRows() {
  const { results } = await env.DB.prepare(
    'SELECT "key", "count", "lastRequest" FROM "rateLimit" ORDER BY "lastRequest"'
  ).all();
  return results;
}

beforeEach(async () => {
  await resetAccounts();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('hashRateLimitKey', () => {
  it('gives the same hash of 64 hexadecimal characters for the same key', async () => {
    const hash = await hashRateLimitKey({ secret: SECRET, key: KEY });

    expect(hash).toMatch(HASH_PATTERN);
    expect(await hashRateLimitKey({ secret: SECRET, key: KEY })).toBe(hash);
    expect(hash).not.toContain(CLIENT_IP);
  });

  it('gives another hash for another key or another secret', async () => {
    const hash = await hashRateLimitKey({ secret: SECRET, key: KEY });

    expect(await hashRateLimitKey({ secret: SECRET, key: `${KEY}x` })).not.toBe(hash);
    expect(await hashRateLimitKey({ secret: `${SECRET}x`, key: KEY })).not.toBe(hash);
  });

  it('hashes an empty key', async () => {
    expect(await hashRateLimitKey({ secret: SECRET, key: '' })).toMatch(HASH_PATTERN);
  });
});

describe('createRateLimitStorage', () => {
  it('lets the requests through up to the maximum, then blocks until the window ends', async () => {
    for (let request = 1; request <= RULE.max; request += 1) {
      expect(await consumeAt({ at: START_MS + request * 1000 })).toEqual({
        allowed: true,
        retryAfter: null,
      });
    }

    const lastAllowedMs = START_MS + RULE.max * 1000;
    expect(await consumeAt({ at: lastAllowedMs + 60_000 })).toEqual({
      allowed: false,
      retryAfter: RULE.window - 60,
    });
    expect(await consumeAt({ at: lastAllowedMs + RULE.window * 1000 - 1 })).toEqual({
      allowed: false,
      retryAfter: 1,
    });
  });

  it('starts a new count once the window has passed since the last request', async () => {
    for (let request = 1; request <= RULE.max; request += 1) await consumeAt();
    expect((await consumeAt()).allowed).toBe(false);

    const afterWindowMs = START_MS + RULE.window * 1000;
    expect(await consumeAt({ at: afterWindowMs })).toEqual({ allowed: true, retryAfter: null });
    expect((await readRows())[0]).toMatchObject({ count: 1, lastRequest: afterWindowMs });
  });

  it('keeps a blocked request out of the count', async () => {
    for (let request = 1; request <= RULE.max + 3; request += 1) await consumeAt();

    expect((await readRows())[0]).toMatchObject({ count: RULE.max, lastRequest: START_MS });
  });

  it('counts each key apart', async () => {
    for (let request = 1; request <= RULE.max; request += 1) await consumeAt();

    expect((await consumeAt()).allowed).toBe(false);
    expect((await consumeAt({ key: '198.51.100.4|/sign-in/email' })).allowed).toBe(true);
    expect((await consumeAt({ key: `${CLIENT_IP}|/sign-up/email` })).allowed).toBe(true);
  });

  it('blocks at once under a rule of one request', async () => {
    const rule = { window: 60, max: 1 };

    expect((await consumeAt({ rule })).allowed).toBe(true);
    expect(await consumeAt({ at: START_MS + 1000, rule })).toEqual({
      allowed: false,
      retryAfter: 59,
    });
  });

  it('keeps the hash of the key, never the IP address', async () => {
    await consumeAt();

    const [row] = await readRows();
    expect(row.key).toBe(await hashRateLimitKey({ secret: SECRET, key: KEY }));
    expect(row.key).not.toContain(CLIENT_IP);
  });

  it('deletes the counts older than the longest window, and only those', async () => {
    await consumeAt({ key: 'old|/sign-in/email' });
    await consumeAt({ at: START_MS + 1, key: 'recent|/sign-in/email' });

    await consumeAt({ at: START_MS + RATE_LIMIT_ROW_LIFETIME_MS + 1 });
    const rows = await readRows();
    expect(rows).toHaveLength(2);
    expect(rows[0].key).toBe(
      await hashRateLimitKey({ secret: SECRET, key: 'recent|/sign-in/email' })
    );
  });
});

/**
 * Writes a count of the rate limit, as `consume` does.
 *
 * @param {object} params
 * @param {string} params.key The hash of the key.
 * @param {number} params.lastRequest The time of its last request, in ms.
 * @returns {Promise<unknown>} Settles once the count is written.
 */
function insertCount({ key, lastRequest }) {
  return env.DB.prepare(
    'INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest") VALUES (?1, ?1, 1, ?2)'
  )
    .bind(key, lastRequest)
    .run();
}

/**
 * Reads the keys of the counts left in the database.
 *
 * @returns {Promise<string[]>} The keys, oldest first.
 */
async function readKeys() {
  return (await readRows()).map(({ key }) => key);
}

describe('pruneRateLimits', () => {
  it('deletes the counts older than the longest window, and gives their number', async () => {
    await insertCount({ key: 'old', lastRequest: START_MS - 1 });
    await insertCount({ key: 'limit', lastRequest: START_MS });
    await insertCount({ key: 'recent', lastRequest: START_MS + 60_000 });

    const now = START_MS + RATE_LIMIT_ROW_LIFETIME_MS;
    expect(await pruneRateLimits({ db: env.DB, now })).toBe(1);
    expect(await readKeys()).toEqual(['limit', 'recent']);
  });

  it('deletes nothing from an empty table', async () => {
    expect(await pruneRateLimits({ db: env.DB, now: START_MS })).toBe(0);
  });
});

describe('the Cron Trigger of the Worker', () => {
  it('deletes the expired counts at the time of the event', async () => {
    await insertCount({ key: 'old', lastRequest: START_MS - 1 });
    await insertCount({ key: 'recent', lastRequest: START_MS + 1 });

    const scheduledTime = START_MS + RATE_LIMIT_ROW_LIFETIME_MS;
    await worker.scheduled({ scheduledTime }, env);
    expect(await readKeys()).toEqual(['recent']);
  });

  it('does nothing on a Worker without its database', async () => {
    await insertCount({ key: 'old', lastRequest: START_MS - 1 });

    const scheduledTime = START_MS + RATE_LIMIT_ROW_LIFETIME_MS;
    await expect(worker.scheduled({ scheduledTime }, { ...env, DB: undefined })).resolves.toBe(
      undefined
    );
    expect(await readKeys()).toEqual(['old']);
  });
});
