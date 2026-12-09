/**
 * @template Item, Result
 * @typedef {object} RunWithConcurrencyParams
 * @property {readonly Item[]} items The items to work on.
 * @property {number} concurrency The most items worked on at once, at least 1.
 * @property {(item: Item, index: number) => Promise<Result>} run Works on one item.
 */

/**
 * Works on items a few at a time: as soon as one is done, the next one starts.
 *
 * @template Item, Result
 * @param {RunWithConcurrencyParams<Item, Result>} params
 * @returns {Promise<Result[]>} The result of each item, in the order of the items. Rejects with
 *   the first failure, once the items under way are done, and starts no other item after it.
 * @throws {RangeError} When the concurrency is not a positive integer.
 */
export async function runWithConcurrency({ items, concurrency, run }) {
  const isValidConcurrency = Number.isInteger(concurrency) && concurrency >= 1;
  if (!isValidConcurrency) throw new RangeError(`Not a valid concurrency: ${concurrency}`);

  const results = new Array(items.length);
  let nextIndex = 0;
  let hasFailed = false;

  const work = async () => {
    while (nextIndex < items.length && !hasFailed) {
      const index = nextIndex;
      nextIndex += 1;
      try {
        results[index] = await run(items[index], index);
      } catch (error) {
        hasFailed = true;
        throw error;
      }
    }
  };

  const workerCount = Math.min(concurrency, items.length);
  const outcomes = await Promise.allSettled(Array.from({ length: workerCount }, work));
  const failure = outcomes.find(({ status }) => status === 'rejected');
  if (failure !== undefined) throw failure.reason;
  return results;
}
