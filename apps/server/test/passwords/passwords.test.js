import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPasswordHashing, isPasswordHash } from '../../src/passwords/utils.js';

/** A password that the accounts accept. */
const PASSWORD = 'echecs2026';

/** The form of a hash of Better Auth: a salt of 16 bytes and a scrypt key of 64, in hexadecimal. */
const HASH_PATTERN = /^[0-9a-f]{32}:[0-9a-f]{128}$/;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the PasswordHasher Durable Object', () => {
  const hasher = env.PASSWORD_HASHER.get(env.PASSWORD_HASHER.newUniqueId());

  it('hashes a password with a new salt each time', async () => {
    const first = await hasher.hash(PASSWORD);
    const second = await hasher.hash(PASSWORD);

    expect(first).toMatch(HASH_PATTERN);
    expect(second).toMatch(HASH_PATTERN);
    expect(first).not.toBe(second);
  });

  it('checks a password against its hash', async () => {
    const hash = await hasher.hash(PASSWORD);

    expect(await hasher.verify({ hash, password: PASSWORD })).toBe(true);
    expect(await hasher.verify({ hash, password: 'echecs2027' })).toBe(false);
    expect(await hasher.verify({ hash, password: '' })).toBe(false);
  });

  it.each([['not-a-hash'], [':key'], ['salt:'], [''], [null]])(
    'refuses the password for the stored value %j, which is not a hash',
    async (hash) => {
      expect(await hasher.verify({ hash, password: PASSWORD })).toBe(false);
    }
  );
});

describe('isPasswordHash', () => {
  it.each([['0a1b:2c3d'], ['a:b']])('recognizes %j', (hash) => {
    expect(isPasswordHash(hash)).toBe(true);
  });

  it.each([['not-a-hash'], [':key'], ['salt:'], [':'], [''], [null], [undefined], [42]])(
    'refuses %j',
    (hash) => {
      expect(isPasswordHash(hash)).toBe(false);
    }
  );
});

describe('createPasswordHashing', () => {
  it('hashes and checks in the Durable Objects, a new one for each call', async () => {
    const newUniqueId = vi.spyOn(env.PASSWORD_HASHER, 'newUniqueId');
    const hashing = createPasswordHashing(env.PASSWORD_HASHER);
    const hash = await hashing.hash(PASSWORD);

    expect(hash).toMatch(HASH_PATTERN);
    expect(await hashing.verify({ hash, password: PASSWORD })).toBe(true);
    expect(await hashing.verify({ hash, password: 'echecs2027' })).toBe(false);
    expect(newUniqueId).toHaveBeenCalledTimes(3);
  });
});
