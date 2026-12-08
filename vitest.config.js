import { defineConfig } from 'vitest/config';

/**
 * The least coverage of each package, just under the measured figures, so that a change that
 * leaves code untested fails the CI.
 */
const COVERAGE_THRESHOLDS = Object.freeze({
  lines: 100,
  functions: 100,
  statements: 99,
  branches: 98,
});

/**
 * One Vitest run for the whole workspace: the tests of the app, in `test/`, and the project of
 * each package, which its own `vitest.config.js` describes. The coverage is measured once for all
 * of them, and each package must reach the thresholds on its own files.
 */
export default defineConfig({
  test: {
    projects: [
      'apps/*',
      'packages/*',
      {
        test: {
          name: 'app',
          include: ['test/**/*.test.js'],
          // Tests run in Node.js; a test of DOM code opts into happy-dom with a
          // `// @vitest-environment happy-dom` comment on its first line.
          environment: 'node',
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['app/js/**/*.js', 'apps/*/src/**/*.{js,jsx}', 'packages/*/src/**/*.js'],
      reporter: ['text', 'html'],
      // One entry per package: a new package adds its own.
      thresholds: {
        'app/js/**': { ...COVERAGE_THRESHOLDS },
        'apps/server/src/**': { ...COVERAGE_THRESHOLDS },
        'apps/web/src/**': { ...COVERAGE_THRESHOLDS },
        'packages/rules/src/**': { ...COVERAGE_THRESHOLDS },
      },
    },
  },
});
