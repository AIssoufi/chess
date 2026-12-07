import { defineProject } from 'vitest/config';

/**
 * The Vitest project of the rules: their tests run in Node.js, since the model has no DOM. The
 * root config runs it with the other projects and measures the coverage of all of them.
 */
export default defineProject({
  test: {
    name: 'rules',
    include: ['test/**/*.test.js'],
    environment: 'node',
  },
});
