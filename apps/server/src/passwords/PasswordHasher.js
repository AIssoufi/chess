import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { DurableObject } from 'cloudflare:workers';
import { isPasswordHash } from './utils.js';

/**
 * The Durable Object that hashes and checks the passwords of the accounts with the scrypt of Better
 * Auth (deviation #413). Scrypt takes about 50 ms of CPU, five times the 10 ms that the Workers Free
 * plan gives a request of the Worker, while a request of a Durable Object may take 30 s; the
 * Worker waits for its answer without spending CPU. It keeps nothing: the Worker reaches a new one
 * for each password, near itself, so that two sign-ins never wait for each other.
 */
export class PasswordHasher extends DurableObject {
  /**
   * Hashes a new password, as Better Auth stores it: its salt and its scrypt key, in hexadecimal.
   *
   * @param {string} password The password, as the player typed it.
   * @returns {Promise<string>} The hash, `<salt>:<key>`.
   */
  hash(password) {
    return hashPassword(password);
  }

  /**
   * Checks a password against the hash that Better Auth stored.
   *
   * @param {object} params
   * @param {string} params.hash The stored hash, `<salt>:<key>`.
   * @param {string} params.password The password, as the player typed it.
   * @returns {Promise<boolean>} Whether they match; `false` for a stored value that is not a hash,
   *   which Better Auth would refuse with an error.
   */
  async verify({ hash, password }) {
    if (!isPasswordHash(hash)) return false;

    return verifyPassword({ hash, password });
  }
}
