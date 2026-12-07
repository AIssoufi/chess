import js from '@eslint/js';
import globals from 'globals';

/**
 * ESLint flat config: the recommended rules everywhere, browser globals for the game and the
 * redirect page, Node.js globals for the configs and the tests, and only those of the language for
 * the sources of the packages. Prettier owns the formatting, and the recommended rules hold no
 * formatting rule, so the two never conflict.
 */
export default [
  { ignores: ['dist/', 'coverage/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  {
    files: ['app/**/*.js', 'redirect/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.config.js', 'packages/*/*.config.js', 'commitlint/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // The UI tests run in happy-dom, and the end-to-end tests run code in the page, so they use the
    // browser globals too.
    files: ['test/**/*.js', 'e2e/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // The tests of the packages run in Node.js. Their sources get no globals beyond the language,
    // so that the rules never reach for a DOM or a network.
    files: ['packages/*/test/**/*.js'],
    languageOptions: { globals: globals.node },
  },
];
