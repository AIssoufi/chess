import { getMigrations } from 'better-auth/db/migration';
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { createAuth } from '../../src/auth/createAuth.js';
import { createPasswordHashing } from '../../src/passwords/utils.js';

describe('the migrations of the accounts', () => {
  it('hold every table and column that Better Auth needs, as the Worker configures it', async () => {
    const auth = createAuth({
      db: env.DB,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: 'https://chess.test',
      sendEmail: async () => {},
      passwordHashing: createPasswordHashing(env.PASSWORD_HASHER),
    });
    const { toBeCreated, toBeAdded } = await getMigrations(auth.options);

    expect(toBeCreated).toEqual([]);
    expect(toBeAdded).toEqual([]);
  });
});
