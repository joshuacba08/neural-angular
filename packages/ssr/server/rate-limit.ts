export interface NeuralRateLimitHit {
  /** Requests counted in the current window, including this one. */
  readonly count: number;
  /** When the current window ends, in milliseconds since the epoch. */
  readonly resetAt: number;
}

/**
 * Counts requests per key in fixed windows. Implement it over Redis, Upstash
 * or Vercel KV to share limits across serverless instances.
 */
export interface NeuralRateLimitStore {
  increment(
    key: string,
    windowMs: number,
  ): NeuralRateLimitHit | Promise<NeuralRateLimitHit>;
}

export interface NeuralMemoryRateLimitStoreOptions {
  /** Most keys kept at once; the oldest windows are dropped first. Default 10 000. */
  maxKeys?: number;
  /** Clock, for tests. */
  now?: () => number;
}

/**
 * An in-process store. Each server instance counts on its own, so on
 * serverless platforms with many instances the effective limit is higher than
 * configured. Use a shared store for cost or abuse limits in production.
 */
export function createNeuralMemoryRateLimitStore(
  options: NeuralMemoryRateLimitStoreOptions = {},
): NeuralRateLimitStore {
  const maxKeys = options.maxKeys ?? 10_000;
  const now = options.now ?? Date.now;
  if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) {
    throw new Error('Neural rate limit maxKeys must be a positive integer.');
  }
  // Map keeps insertion order, so the first entries are the oldest windows.
  const windows = new Map<string, { count: number; resetAt: number }>();

  return {
    increment(key, windowMs) {
      const time = now();
      let entry = windows.get(key);
      if (!entry || entry.resetAt <= time) {
        windows.delete(key);
        entry = { count: 0, resetAt: time + windowMs };
        windows.set(key, entry);
        for (const [oldKey, old] of windows) {
          if (windows.size <= maxKeys && old.resetAt > time) break;
          windows.delete(oldKey);
        }
      }
      entry.count += 1;
      return { count: entry.count, resetAt: entry.resetAt };
    },
  };
}
