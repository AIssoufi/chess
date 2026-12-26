import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';

/**
 * ESLint flat config: the recommended rules everywhere, browser globals for the React app and the
 * redirect page, those of a service worker for the Worker, Node.js globals for the configs and the
 * tests, and only those of the language for the sources of the packages. The React app adds the
 * rules of hooks and those of Fast Refresh. Prettier owns the formatting, and none of these configs
 * holds a formatting rule, so the two never conflict.
 */
export default [
  {
    ignores: [
      '**/dist/',
      '**/coverage/',
      '**/.wrangler/',
      'test-results/',
      'playwright-report/',
      // The engine of the React app, copied as it is from the stockfish package.
      'apps/web/public/engine/',
    ],
  },
  js.configs.recommended,
  {
    files: ['redirect/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    // The React app: its components are .jsx files, which ESLint only lints once a config names
    // them.
    files: ['apps/web/src/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      ...reactHooks.configs.flat.recommended.plugins,
      ...reactRefresh.configs.vite.plugins,
    },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      ...reactRefresh.configs.vite.rules,
    },
  },
  {
    // The Worker runs in workerd, whose globals are those of a service worker: `fetch`, `Request`,
    // `Response`, `URL`, never those of a page nor of Node.js.
    files: ['apps/server/src/**/*.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    // The rules of the finished games know nothing of what surrounds them (their use cases, the
    // database, the requests), so that they are tested alone.
    files: ['apps/server/src/games/domain/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/application/**', '**/infra/**', '**/http/**', '../../*', 'cloudflare:*'],
              message: 'domain/ imports nothing but itself and @chess/rules.',
            },
          ],
        },
      ],
    },
  },
  {
    // The use cases of the finished games receive what they need outside as parameters.
    files: ['apps/server/src/games/application/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infra/**', '**/http/**', '../../*', 'cloudflare:*'],
              message: 'application/ imports nothing but itself and domain/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '*.config.js',
      'apps/*/*.config.js',
      'apps/*/vitest.setup.js',
      'apps/*/scripts/**/*.js',
      'apps/*/test/**/*.js',
      'packages/*/*.config.js',
      'commitlint/**/*.js',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    // The tests of the tooling may run in happy-dom, and the end-to-end tests run code in the page,
    // so they use the browser globals too.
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
