import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { findProfile, isPseudoTaken, savePseudo } from '../../src/profile/queries.js';
import { resetAccounts } from '../helpers/accounts.js';

/** The time of the writes of the tests. */
const NOW = new Date('2026-12-09T10:00:00.000Z');

/**
 * Writes a Better Auth user, which a profile needs.
 *
 * @param {string} id The id of the user.
 * @returns {Promise<unknown>} Settles once the user is written.
 */
function insertUser(id) {
  return env.DB.prepare(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES (?, '', ?, 0, ?, ?)`
  )
    .bind(id, `${id}@exemple.fr`, NOW.toISOString(), NOW.toISOString())
    .run();
}

beforeEach(async () => {
  await resetAccounts();
  await insertUser('ada');
  await insertUser('magnus');
});

describe('savePseudo', () => {
  it('writes the profile of a player who has none', async () => {
    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada', now: NOW })).toBe('saved');

    expect(await findProfile({ db: env.DB, userId: 'ada' })).toEqual({
      pseudo: 'Ada',
      createdAt: NOW.toISOString(),
    });
  });

  it('changes the pseudo of a profile and keeps the time it was written', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada', now: NOW });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Lovelace' })).toBe('saved');
    expect(await findProfile({ db: env.DB, userId: 'ada' })).toEqual({
      pseudo: 'Lovelace',
      createdAt: NOW.toISOString(),
    });
  });

  it('dates a new profile now by default', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });
    const { createdAt } = await findProfile({ db: env.DB, userId: 'ada' });

    expect(Date.now() - Date.parse(createdAt)).toBeLessThan(60_000);
  });

  it('refuses a pseudo that another player has, whatever the case of its ASCII letters', async () => {
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Magnus' });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'mAGNUS' })).toBe('taken');
    expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
  });

  it.each([
    ['Élodie', 'élodie'],
    ['élodie', 'Élodie'],
    ['Élodie', 'ÉLODIE'],
    ['Zoé', 'ZOÉ'],
    ['Straße', 'STRAẞE'],
  ])(
    'refuses %j to another player once %j is kept, the case of an accented letter aside',
    async (kept, other) => {
      await savePseudo({ db: env.DB, userId: 'magnus', pseudo: kept });

      expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: other })).toBe('taken');
      expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
    }
  );

  it('keeps a pseudo that differs from another one by an accent', async () => {
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Élodie' });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Elodie' })).toBe('saved');
    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'élodié' })).toBe('saved');
  });

  it('keeps the old pseudo of a profile when the new one is taken', async () => {
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Magnus' });
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'magnus' })).toBe('taken');
    expect((await findProfile({ db: env.DB, userId: 'ada' })).pseudo).toBe('Ada');
  });

  it('lets a player change the case of its own pseudo', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'ada' });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'ADA' })).toBe('saved');
    expect((await findProfile({ db: env.DB, userId: 'ada' })).pseudo).toBe('ADA');
  });

  it('lets a player change the case of the accented letters of its own pseudo', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'élodie' });

    expect(await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Élodie' })).toBe('saved');
    expect((await findProfile({ db: env.DB, userId: 'ada' })).pseudo).toBe('Élodie');
  });

  it('frees the old pseudo of a player who changes it', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Élodie' });
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });

    expect(await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'élodie' })).toBe('saved');
  });

  it('throws any other error of the database, such as a user that does not exist', async () => {
    await expect(savePseudo({ db: env.DB, userId: 'nobody', pseudo: 'Nobody' })).rejects.toThrow(
      /FOREIGN KEY constraint failed/
    );
  });
});

describe('isPseudoTaken', () => {
  it('finds a pseudo whatever the case of its ASCII letters', async () => {
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Magnus' });

    expect(await isPseudoTaken({ db: env.DB, pseudo: 'Magnus' })).toBe(true);
    expect(await isPseudoTaken({ db: env.DB, pseudo: 'MAGNUS' })).toBe(true);
    expect(await isPseudoTaken({ db: env.DB, pseudo: 'Magnus2' })).toBe(false);
  });

  it('finds a pseudo whatever the case of its accented letters, not without them', async () => {
    await savePseudo({ db: env.DB, userId: 'magnus', pseudo: 'Élodie' });

    expect(await isPseudoTaken({ db: env.DB, pseudo: 'élodie' })).toBe(true);
    expect(await isPseudoTaken({ db: env.DB, pseudo: 'ÉLODIE' })).toBe(true);
    expect(await isPseudoTaken({ db: env.DB, pseudo: 'Elodie' })).toBe(false);
  });

  it('finds nothing in an empty table', async () => {
    expect(await isPseudoTaken({ db: env.DB, pseudo: 'Magnus' })).toBe(false);
  });
});

describe('findProfile', () => {
  it('gives null to a player without a profile', async () => {
    expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
    expect(await findProfile({ db: env.DB, userId: 'nobody' })).toBeNull();
  });
});

describe('the table profile', () => {
  it('is deleted with its user, as the sessions and the passwords are', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });
    await env.DB.prepare(`DELETE FROM "user" WHERE "id" = 'ada'`).run();

    expect(await findProfile({ db: env.DB, userId: 'ada' })).toBeNull();
  });

  it('keeps the key of the pseudo, in lowercase, and changes it with the pseudo', async () => {
    const readKey = async () =>
      (await env.DB.prepare('SELECT pseudo_key AS pseudoKey FROM profile').first()).pseudoKey;

    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Élodie' });
    expect(await readKey()).toBe('élodie');

    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'ZOÉ' });
    expect(await readKey()).toBe('zoé');
  });

  it('starts the settings empty and refuses settings that are not JSON', async () => {
    await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });
    const { settings } = await env.DB.prepare('SELECT settings FROM profile').first();

    expect(settings).toBe('{}');
    await expect(env.DB.prepare(`UPDATE profile SET settings = 'not json'`).run()).rejects.toThrow(
      /CHECK constraint failed/
    );
  });
});
