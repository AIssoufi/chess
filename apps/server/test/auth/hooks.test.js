import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDatabaseHooks } from '../../src/auth/hooks.js';
import { findProfile, savePseudo } from '../../src/profile/queries.js';
import { resetAccounts } from '../helpers/accounts.js';

/** The hooks of the tables of Better Auth. */
const DATABASE_HOOKS = createDatabaseHooks({ db: env.DB });

/** The hook that runs once Better Auth wrote a user. */
const { after: afterUserCreated } = DATABASE_HOOKS.user.create;

/** What the hooks write in place of the IP address and the browser of a session. */
const NO_SESSION_TRACKING = Object.freeze({ ipAddress: null, userAgent: null });

/** The time of the writes of the tests. */
const NOW = '2026-12-09T10:00:00.000Z';

/**
 * Writes a Better Auth user, as Better Auth does before the hook runs.
 *
 * @param {string} id The id of the user.
 * @returns {Promise<unknown>} Settles once the user is written.
 */
function insertUser(id) {
  return env.DB.prepare(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES (?, '', ?, 0, ?, ?)`
  )
    .bind(id, `${id}@exemple.fr`, NOW, NOW)
    .run();
}

beforeEach(async () => {
  await resetAccounts();
  await insertUser('ada');
});

describe('the hook after the creation of a user', () => {
  it('writes the profile of a sign-up with its pseudo', async () => {
    await afterUserCreated({ id: 'ada' }, { path: '/sign-up/email', body: { pseudo: ' Ada ' } });

    expect((await findProfile({ db: env.DB, userId: 'ada' })).pseudo).toBe('Ada');
  });

  it('leaves the account without a profile when another player took the pseudo meanwhile', async () => {
    await insertUser('magnus');
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Ada' });

    await afterUserCreated({ id: 'ada' }, { path: '/sign-up/email', body: { pseudo: 'ada' } });
    expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
  });

  it.each([
    ['another route', { path: '/sign-in/social', body: { pseudo: 'Ada' } }],
    ['a sign-up without a pseudo', { path: '/sign-up/email', body: {} }],
    ['a sign-up with a bad pseudo', { path: '/sign-up/email', body: { pseudo: 'a b' } }],
    ['a sign-up without a body', { path: '/sign-up/email' }],
    ['a sign-up whose body is not an object', { path: '/sign-up/email', body: 'Ada' }],
    ['no request', null],
  ])('writes no profile for %s', async (_case, context) => {
    await afterUserCreated({ id: 'ada' }, context);

    expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
  });
});

describe('the hooks before each write of a user or a session', () => {
  it.each([
    ['the creation of a user', DATABASE_HOOKS.user.create, { image: null }],
    ['the update of a user', DATABASE_HOOKS.user.update, { image: null }],
    ['the creation of a session', DATABASE_HOOKS.session.create, NO_SESSION_TRACKING],
    ['the update of a session', DATABASE_HOOKS.session.update, NO_SESSION_TRACKING],
  ])('clear what the privacy page promises never to keep, on %s', async (_case, hooks, cleared) => {
    const row = { id: 'ada', image: 'https://exemple.fr/ada.png', ipAddress: '203.0.113.7' };

    expect(await hooks.before({ ...row, userAgent: 'Firefox' }, null)).toEqual({ data: cleared });
  });
});
