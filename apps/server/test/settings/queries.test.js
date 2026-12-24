import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { findSettings, saveSettings } from '../../src/settings/queries.js';
import { insertUser, resetAccounts } from '../helpers/accounts.js';

/**
 * Keeps settings in the account of `ada`.
 *
 * @param {object} changes The `settings` and `initialSettings` of `saveSettings`.
 * @returns {Promise<void>}
 */
function save(changes) {
  return saveSettings({ db: env.DB, userId: 'ada', ...changes });
}

/**
 * Reads the settings of the account of `ada`.
 *
 * @returns {Promise<Record<string, unknown>>} The settings.
 */
function find() {
  return findSettings({ db: env.DB, userId: 'ada' });
}

beforeEach(async () => {
  await resetAccounts();
  await insertUser('ada').run();
});

describe('findSettings', () => {
  it('gives no setting for an account that keeps none', async () => {
    expect(await find()).toEqual({});
  });

  it('gives no setting for a player who does not exist', async () => {
    expect(await findSettings({ db: env.DB, userId: 'nobody' })).toEqual({});
  });

  it('gives a value that this version of the site does not know as it is written', async () => {
    await env.DB.prepare('INSERT INTO player_settings (user_id, settings) VALUES (?, ?)')
      .bind('ada', '{"theme":"sepia","sounds":3}')
      .run();

    expect(await find()).toEqual({ theme: 'sepia', sounds: 3 });
  });
});

describe('saveSettings', () => {
  it('keeps the first settings of an account', async () => {
    await save({ settings: { theme: 'light', autoQueen: true } });

    expect(await find()).toEqual({ theme: 'light', autoQueen: true });
  });

  it('replaces the settings that change and leaves the others', async () => {
    await save({ settings: { theme: 'light', autoQueen: true } });
    await save({ settings: { autoQueen: false } });

    expect(await find()).toEqual({ theme: 'light', autoQueen: false });
  });

  it('fills only the settings that the account does not keep', async () => {
    await save({ settings: { theme: 'light' } });
    await save({ initialSettings: { theme: 'dark', reducesMotion: false } });

    expect(await find()).toEqual({ theme: 'light', reducesMotion: false });
  });

  it.each([
    ['a new account', async () => {}],
    ['an account that keeps settings', () => save({ settings: { theme: 'system' } })],
  ])('puts a change before the initial value of the same setting, for %s', async (_case, start) => {
    await start();
    await save({ settings: { theme: 'light' }, initialSettings: { theme: 'dark' } });

    expect(await find()).toEqual({ theme: 'light' });
  });

  it('keeps the changes of devices that write at the same moment', async () => {
    await Promise.all([
      save({ settings: { theme: 'light' } }),
      save({ settings: { autoQueen: true } }),
      save({ initialSettings: { reducesMotion: true } }),
    ]);

    expect(await find()).toEqual({ theme: 'light', autoQueen: true, reducesMotion: true });
  });

  it('keeps an empty object without any setting', async () => {
    await save({});

    expect(await find()).toEqual({});
  });
});
