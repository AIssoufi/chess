import { HASH_SEPARATOR } from './constants.js';

/**
 * The hashing of the passwords that Better Auth uses, in place of its own (its option
 * `emailAndPassword.password`).
 *
 * @typedef {object} PasswordHashing
 * @property {(password: string) => Promise<string>} hash Hashes a new password.
 * @property {(params: { hash: string, password: string }) => Promise<boolean>} verify Checks a
 *   password against its hash.
 */

/**
 * Hashes and checks the passwords in a `PasswordHasher` Durable Object rather than in the Worker,
 * whose 10 ms of CPU a scrypt hash would pass (deviation #413). Each call reaches a new object,
 * created near the Worker, which keeps nothing.
 *
 * @param {DurableObjectNamespace} namespace The binding `PASSWORD_HASHER` of the Worker.
 * @returns {PasswordHashing} The hashing, for Better Auth.
 */
export function createPasswordHashing(namespace) {
  const reachHasher = () => namespace.get(namespace.newUniqueId());
  return {
    hash: (password) => reachHasher().hash(password),
    verify: ({ hash, password }) => reachHasher().verify({ hash, password }),
  };
}

/**
 * Tells whether a value has the form of a hash of Better Auth, a salt and a key around a colon,
 * which its `verifyPassword` refuses with an error otherwise.
 *
 * @param {unknown} hash The stored value.
 * @returns {boolean} Whether it holds a salt and a key.
 * @example
 * isPasswordHash('0a1b:2c3d'); // true
 * isPasswordHash('not-a-hash'); // false
 */
export function isPasswordHash(hash) {
  if (typeof hash !== 'string') return false;

  const [salt, key] = hash.split(HASH_SEPARATOR);
  return Boolean(salt) && Boolean(key);
}
