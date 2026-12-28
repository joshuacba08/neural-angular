import { setTimeout as delay } from 'node:timers/promises';

const rows = new Map([
  ['42', '{"id":"42","name":"Notebook","price":12.5}'],
  ['slow', '{"id":"slow","name":"Slow notebook","price":20}'],
  ['flaky', '{"id":"flaky","name":"Recovered notebook","price":30}'],
  ['flaky-ssr', '{"id":"flaky-ssr","name":"Recovered lamp","price":40}'],
  ['flaky-once', '{"id":"flaky-once","name":"Counted lamp","price":45}'],
  // The supplier changed the price to text without notice.
  ['broken', '{"id":"broken","name":"Broken notebook","price":"12.50"}'],
]);

/**
 * Stands in for a supplier's API, without an account or a network. Each source
 * fails on the odd reads of each flaky product, so a retry always recovers. The result is
 * `any`, like every JSON body: no type protects the caller from `broken`.
 */
export function createProductSource() {
  const reads = new Map<string, number>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return async (id: string, signal: AbortSignal): Promise<any> => {
    if (id === 'slow') await delay(5_000, undefined, { signal });
    const row = rows.get(id);
    if (row && id.startsWith('flaky')) {
      const read = (reads.get(id) ?? 0) + 1;
      reads.set(id, read);
      if (read % 2 === 1) throw new Error('The supplier is unavailable.');
    }
    return row && JSON.parse(row);
  };
}
