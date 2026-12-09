import { MS_PER_S, RATE_LIMIT_KEY_HASH, RATE_LIMIT_ROW_LIFETIME_MS } from './constants.js';

/** The base in which a byte of the hash is written, on two characters. */
const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;

/** Deletes the counts whose last request is older than the longest window: `?1` is the cutoff. */
const PRUNE_SQL = 'DELETE FROM "rateLimit" WHERE "lastRequest" < ?1';

/**
 * Counts a request of a key, `?2` its hash, at `?3` (ms): a first request, or one after the window
 * of `?4` ms, starts a count at 1; one inside it adds 1 while the count is under the maximum `?5`.
 * It writes nothing, and returns no row, when the count has reached the maximum inside the window.
 */
const CONSUME_SQL = `INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest") VALUES (?1, ?2, 1, ?3)
ON CONFLICT ("key") DO UPDATE SET
  "count" = CASE WHEN ?3 - "lastRequest" >= ?4 THEN 1 ELSE "count" + 1 END,
  "lastRequest" = ?3
WHERE ?3 - "lastRequest" >= ?4 OR "count" < ?5
RETURNING "count"`;

/** Reads the time of the last request counted for a key, `?1` its hash. */
const LAST_REQUEST_SQL = 'SELECT "lastRequest" FROM "rateLimit" WHERE "key" = ?1';

/**
 * Prepares the deletion of the counts whose last request is older than the longest window.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {number} params.now The current time, in ms.
 * @returns {D1PreparedStatement} The statement, to run or to batch.
 */
function preparePrune({ db, now }) {
  return db.prepare(PRUNE_SQL).bind(now - RATE_LIMIT_ROW_LIFETIME_MS);
}

/**
 * Deletes the counts of the rate limit whose last request is older than the longest window, so
 * that the hash of an IP address stays at most that window, 15 minutes, plus the interval of the
 * Cron Trigger that calls it, 15 minutes: half an hour, as the privacy page says (#423).
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {number} params.now The current time, in ms.
 * @returns {Promise<number>} The number of counts deleted.
 */
export async function pruneRateLimits({ db, now }) {
  const { meta } = await preparePrune({ db, now }).run();
  return meta.changes;
}

/**
 * Hashes a key of the rate limit with HMAC-SHA-256, keyed with the secret of Better Auth: the same
 * key always gives the same hash, from which nobody without the secret finds the IP address.
 *
 * @param {object} params
 * @param {string} params.secret The secret of Better Auth.
 * @param {string} params.key The key that Better Auth counts, `<IP address>|<route>`.
 * @returns {Promise<string>} The hash, in 64 hexadecimal characters.
 * @example
 * await hashRateLimitKey({ secret: 's', key: '203.0.113.7|/sign-in/email' }); // '5f0c…'
 */
export async function hashRateLimitKey({ secret, key }) {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    RATE_LIMIT_KEY_HASH,
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    RATE_LIMIT_KEY_HASH.name,
    cryptoKey,
    encoder.encode(key)
  );
  return [...new Uint8Array(signature)]
    .map((byte) => byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, '0'))
    .join('');
}

/**
 * Builds the storage of the rate limit of Better Auth (its option `rateLimit.customStorage`): the
 * counts of its table `rateLimit`, as its own database storage keeps them, but each under a hash of
 * its key, which holds the IP address of the visitor, rather than the key itself (#416). Each
 * request also deletes the counts older than `RATE_LIMIT_ROW_LIFETIME_MS`.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.secret The secret of Better Auth, which keys the hash.
 * @returns {{ consume: (key: string, rule: { window: number, max: number }) => Promise<{ allowed:
 *   boolean, retryAfter: number | null }> }} The storage: `consume` counts a request of a key under
 *   the rule of its route (`window` in seconds) and tells whether it may go on, and otherwise in
 *   how many seconds.
 */
export function createRateLimitStorage({ db, secret }) {
  return {
    async consume(key, rule) {
      const now = Date.now();
      const windowMs = rule.window * MS_PER_S;
      const hashedKey = await hashRateLimitKey({ secret, key });
      const [, counted, last] = await db.batch([
        preparePrune({ db, now }),
        db.prepare(CONSUME_SQL).bind(crypto.randomUUID(), hashedKey, now, windowMs, rule.max),
        db.prepare(LAST_REQUEST_SQL).bind(hashedKey),
      ]);
      const isCounted = counted.results.length > 0;
      if (isCounted) return { allowed: true, retryAfter: null };

      const [{ lastRequest }] = last.results;
      return { allowed: false, retryAfter: Math.ceil((lastRequest + windowMs - now) / MS_PER_S) };
    },
  };
}
