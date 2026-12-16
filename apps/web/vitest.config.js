import { defineProject, mergeConfig } from 'vitest/config';
import { getMaxWorkers } from '../../vitest.workers.js';
import viteConfig from './vite.config.js';

/**
 * The Vitest project of the React app, on top of its Vite config so that the tests compile the JSX
 * as the build does. Its components render in happy-dom; a test that needs Node.js alone, such as
 * the build check, opts out with a `// @vitest-environment node` comment on its first line. The
 * root config runs it with the other projects, all with the workers of `vitest.workers.js`, and
 * measures the coverage of all of them.
 */
export default mergeConfig(
  viteConfig,
  defineProject({
    test: {
      name: 'web',
      include: ['src/**/*.test.{js,jsx}', 'test/**/*.test.js'],
      environment: 'happy-dom',
      setupFiles: ['./vitest.setup.js'],
      maxWorkers: getMaxWorkers(process.env),
    },
  })
);
