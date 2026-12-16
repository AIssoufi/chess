import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMaxWorkers, LOCAL_MAX_WORKERS } from '../vitest.workers.js';

/** The root of the repository, where the root configs sit. */
const REPOSITORY_ROOT = fileURLToPath(new URL('../', import.meta.url));

/**
 * Every Vitest config of the workspace, from the root of the repository: the root one, which the
 * tooling project inherits, and that of each app and package.
 */
const VITEST_CONFIGS = Object.freeze([
  'vitest.config.js',
  ...globSync('{apps,packages}/*/vitest.config.js', { cwd: REPOSITORY_ROOT }).sort(),
]);

/** The Playwright config, from the root of the repository. */
const PLAYWRIGHT_CONFIG = 'playwright.config.js';

/** The browsers that Playwright runs at once outside the CI. */
const LOCAL_PLAYWRIGHT_WORKERS = 1;

/**
 * A port for the preview server of the Playwright config, set beforehand so that loading the config
 * looks for no free port.
 */
const ANY_PREVIEW_PORT = '4173';

/** The value of `CI` that GitHub Actions sets on its runners. */
const GITHUB_ACTIONS_CI = 'true';

// The Vitest config of the Worker copies the site files into a cache folder when it loads: the
// tests below load it again, so those writes do nothing here, lest they race with the tests of the
// `server` project, which read that folder.
vi.mock('node:fs', async (importOriginal) => ({
  ...(await importOriginal()),
  copyFileSync: vi.fn(),
  mkdirSync: vi.fn(),
  rmSync: vi.fn(),
}));

/**
 * Loads a config again with `CI` set to a value, since a config reads the environment once, when
 * it loads.
 *
 * @param {object} params
 * @param {string} params.path The path of the config from the root of the repository.
 * @param {string} params.ci The value of `CI`, empty outside the CI.
 * @returns {Promise<object>} The default export of the config.
 */
async function loadConfig({ path, ci }) {
  vi.stubEnv('CI', ci);
  vi.resetModules();
  const { default: config } = await import(/* @vite-ignore */ `${REPOSITORY_ROOT}${path}`);
  return config;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getMaxWorkers', () => {
  it.each([
    ['no CI variable', {}],
    ['an empty CI variable', { CI: '' }],
    ['other variables only', { GITHUB_ACTIONS: '', HOME: '/root' }],
  ])('caps the workers with %s', (_, env) => {
    expect(getMaxWorkers(env)).toBe(LOCAL_MAX_WORKERS);
  });

  it.each([GITHUB_ACTIONS_CI, '1', 'yes'])('keeps the default of Vitest when CI is "%s"', (ci) => {
    expect(getMaxWorkers({ CI: ci })).toBeUndefined();
  });

  it.each([undefined, null])('caps the workers without an environment (%s)', (env) => {
    expect(getMaxWorkers(env)).toBe(LOCAL_MAX_WORKERS);
  });

  it('caps the workers at two', () => {
    expect(LOCAL_MAX_WORKERS).toBe(2);
  });
});

describe('the Vitest configs', () => {
  it('include the root config and those of the apps and the packages', () => {
    expect(VITEST_CONFIGS).toEqual(
      expect.arrayContaining([
        'vitest.config.js',
        'apps/server/vitest.config.js',
        'apps/web/vitest.config.js',
        'packages/rules/vitest.config.js',
      ])
    );
  });

  it.each(VITEST_CONFIGS)('run %s on two workers at most outside the CI', async (path) => {
    const config = await loadConfig({ path, ci: '' });

    expect(config.test.maxWorkers).toBe(LOCAL_MAX_WORKERS);
  });

  it.each(VITEST_CONFIGS)('keep the default workers of Vitest in %s on the CI', async (path) => {
    const config = await loadConfig({ path, ci: GITHUB_ACTIONS_CI });

    expect(config.test.maxWorkers).toBeUndefined();
  });
});

describe('the Playwright config', () => {
  it('runs one browser at a time outside the CI', async () => {
    vi.stubEnv('E2E_PORT', ANY_PREVIEW_PORT);

    const config = await loadConfig({ path: PLAYWRIGHT_CONFIG, ci: '' });

    expect(config.workers).toBe(LOCAL_PLAYWRIGHT_WORKERS);
    expect(config.forbidOnly).toBe(false);
  });

  it('keeps the default workers of Playwright on the CI', async () => {
    vi.stubEnv('E2E_PORT', ANY_PREVIEW_PORT);

    const config = await loadConfig({ path: PLAYWRIGHT_CONFIG, ci: GITHUB_ACTIONS_CI });

    expect(config.workers).toBeUndefined();
    expect(config.forbidOnly).toBe(true);
  });
});
