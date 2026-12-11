/// <reference types="node" />

import { NeuralSecret } from './env.js';
import type { NeuralRateLimitHit, NeuralRateLimitStore } from './rate-limit.js';
import { registerNeuralSecretValue } from './redact.js';

/**
 * Counts a fixed window atomically: the first hit sets the expiry, and a key
 * left without one (for example after a failed write) gets it back.
 * Returns { count, remaining milliseconds }.
 */
export const NEURAL_RATE_LIMIT_SCRIPT = `local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {count, ttl}`;

/** Runs a Lua script, as `redis.eval(script, keys, args)` does in most clients. */
export type NeuralRedisEval = (
  script: string,
  keys: string[],
  args: string[],
) => Promise<unknown>;

export interface NeuralRedisRateLimitStoreOptions {
  /** Adapter to your Redis client. With ioredis: `(s, k, a) => redis.eval(s, k.length, ...k, ...a)`. */
  eval: NeuralRedisEval;
  /** Key prefix. Default `neural:rl:`. */
  prefix?: string;
  /** Store a SHA-256 of the key, so Redis holds no client IPs. Default true. */
  hashKeys?: boolean;
}

/**
 * A rate limit store shared by every server instance, over any Redis client.
 * Pass it to `defineNeuralApiRoute({ rateLimit: { store } })`.
 */
export function createNeuralRedisRateLimitStore(
  options: NeuralRedisRateLimitStoreOptions,
): NeuralRateLimitStore {
  const prefix = options.prefix ?? 'neural:rl:';
  const hashKeys = options.hashKeys ?? true;
  return {
    async increment(key, windowMs): Promise<NeuralRateLimitHit> {
      const redisKey = prefix + (hashKeys ? await hashKey(key) : key);
      const result = await options.eval(
        NEURAL_RATE_LIMIT_SCRIPT,
        [redisKey],
        [String(windowMs)],
      );
      return toHit(result, windowMs);
    },
  };
}

export interface NeuralUpstashRateLimitStoreOptions {
  /**
   * REST URL. Defaults to `UPSTASH_REDIS_REST_URL`, then `KV_REST_API_URL`
   * (the name Vercel's Upstash integration uses).
   */
  url?: string | URL;
  /** REST token. Defaults to `UPSTASH_REDIS_REST_TOKEN`, then `KV_REST_API_TOKEN`. */
  token?: string | NeuralSecret;
  prefix?: string;
  hashKeys?: boolean;
  /** A slow store fails the request (503) instead of delaying it. Default 1000 ms. */
  timeoutMs?: number;
  /** For tests. Defaults to the global `fetch`. */
  fetch?: typeof fetch;
}

/**
 * A rate limit store on Upstash Redis through its REST API, which works from
 * serverless functions without a connection pool. No SDK needed.
 */
export function createNeuralUpstashRateLimitStore(
  options: NeuralUpstashRateLimitStoreOptions = {},
): NeuralRateLimitStore {
  const env = readEnv();
  const rawUrl =
    options.url ?? env['UPSTASH_REDIS_REST_URL'] ?? env['KV_REST_API_URL'];
  const rawToken =
    options.token ??
    env['UPSTASH_REDIS_REST_TOKEN'] ??
    env['KV_REST_API_TOKEN'];
  if (!rawUrl || !rawToken) {
    throw new Error(
      'Upstash rate limit store needs a REST URL and token: set ' +
        'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL ' +
        'and KV_REST_API_TOKEN), or pass url and token.',
    );
  }
  const url = new URL(String(rawUrl).trim());
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new Error('Upstash REST URL must use https.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error(
      'Upstash REST URL must not contain credentials, query or fragment.',
    );
  }
  const token =
    rawToken instanceof NeuralSecret ? rawToken.reveal() : rawToken.trim();
  registerNeuralSecretValue(token);
  const timeoutMs = options.timeoutMs ?? 1000;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error('Upstash timeoutMs must be a positive integer.');
  }
  const send = options.fetch ?? fetch;

  return createNeuralRedisRateLimitStore({
    prefix: options.prefix,
    hashKeys: options.hashKeys,
    async eval(script, keys, args) {
      const response = await send(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          'EVAL',
          script,
          String(keys.length),
          ...keys,
          ...args,
        ]),
        signal: AbortSignal.timeout(timeoutMs),
      });
      let payload: { result?: unknown; error?: unknown } | undefined;
      try {
        payload = (await response.json()) as typeof payload;
      } catch {
        payload = undefined;
      }
      if (!response.ok || payload?.error !== undefined) {
        throw new Error(
          `Upstash rate limit request failed with ${response.status}` +
            (typeof payload?.error === 'string' ? `: ${payload.error}` : '.'),
        );
      }
      return payload?.result;
    },
  });
}

function toHit(result: unknown, windowMs: number): NeuralRateLimitHit {
  if (!Array.isArray(result) || result.length !== 2) {
    throw new Error('Unexpected rate limit script result.');
  }
  const count = Number(result[0]);
  const ttl = Number(result[1]);
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isFinite(ttl)) {
    throw new Error('Unexpected rate limit script result.');
  }
  return {
    count,
    resetAt: Date.now() + Math.min(Math.max(ttl, 0), windowMs),
  };
}

async function hashKey(key: string): Promise<string> {
  // Web Crypto keeps this entry free of Node.js imports.
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  );
  return Buffer.from(digest).toString('base64url').slice(0, 32);
}

function readEnv(): Record<string, string | undefined> {
  return (
    (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env ?? {}
  );
}
