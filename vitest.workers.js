/**
 * The most test files that Vitest runs at once outside the CI. The agents' sessions share a server
 * of 4 threads, and each worker of the `server` project starts a workerd of its own.
 */
export const LOCAL_MAX_WORKERS = 2;

/**
 * The `maxWorkers` of every Vitest config of the workspace: `LOCAL_MAX_WORKERS` outside the CI, and
 * none in the CI, where Vitest keeps its default of one worker per core but one. A file-based
 * project does not inherit it from the root config, and Vitest refuses to run together projects
 * whose `maxWorkers` differ, so the root config and each project take this same value.
 *
 * @param {Record<string, string | undefined>} env The environment of the run, in which the CI sets
 *   `CI`.
 * @returns {number | undefined} `LOCAL_MAX_WORKERS`, or `undefined` in the CI.
 * @example
 * getMaxWorkers({}); // 2
 * getMaxWorkers({ CI: 'true' }); // undefined
 */
export function getMaxWorkers(env) {
  const isCi = Boolean(env?.CI);
  return isCi ? undefined : LOCAL_MAX_WORKERS;
}
