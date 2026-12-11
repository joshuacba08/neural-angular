import type { NeuralCanarySearch } from './canary.js';
import type { NeuralVerifyCheckId } from './config.js';
import {
  isNeuralPubliclyCacheable,
  NEURAL_VERIFY_FOREIGN_HOST,
  type NeuralExchange,
} from './probe.js';

type Add = (id: NeuralVerifyCheckId, target: string, message: string) => void;

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const RATE_LIMIT_HEADERS = [
  'ratelimit',
  'ratelimit-limit',
  'ratelimit-policy',
  'x-ratelimit-limit',
];

/**
 * Evaluates the cache, Host, API and header checks over the exchanges.
 * `requestSearch` finds the Cookie and Authorization canaries sent by the
 * reflection probes.
 */
export function evaluateNeuralHttpChecks(
  exchanges: readonly NeuralExchange[],
  requestSearch: NeuralCanarySearch,
  options: { expectHsts: boolean },
  add: Add,
): void {
  for (const exchange of exchanges) {
    const cacheable = isNeuralPubliclyCacheable(exchange.headers);
    const cacheControl = header(exchange, 'cache-control');

    // cache.private
    if (exchange.probe === 'page' && exchange.declaredCacheControl) {
      const declared = exchange.declaredCacheControl.toLowerCase();
      const sent = cacheControl.toLowerCase();
      const missing = ['private', 'no-store'].filter(
        (directive) =>
          new RegExp(`\\b${directive}\\b`).test(declared) &&
          !new RegExp(`\\b${directive}\\b`).test(sent),
      );
      if (
        missing.length > 0 ||
        (/\b(?:private|no-store)\b/.test(declared) && cacheable)
      ) {
        add(
          'cache.private',
          exchange.label,
          `declared "${exchange.declaredCacheControl}", sent ${describe(exchange)}`,
        );
      }
    }

    // cache.cookie
    if (cacheable && exchange.headers['set-cookie'] !== undefined) {
      add(
        'cache.cookie',
        exchange.label,
        `sets a cookie on a response sent ${describe(exchange)}`,
      );
    }

    // cache.reflection
    if (exchange.probe === 'reflection' && cacheable) {
      const hits = [
        ...requestSearch.find(exchange.body),
        ...requestSearch.find(exchange.headerText),
      ];
      for (const name of new Set(hits.map((hit) => hit.name))) {
        add(
          'cache.reflection',
          exchange.label,
          `echoes the request's ${name} in a response sent ${describe(exchange)}`,
        );
      }
    }

    // host.poisoning
    if (
      (exchange.probe === 'foreign-host' ||
        exchange.probe === 'forwarded-host') &&
      exchange.status !== null &&
      exchange.status < 400
    ) {
      const where = [
        exchange.body.includes(NEURAL_VERIFY_FOREIGN_HOST) ? 'the body' : '',
        header(exchange, 'location').includes(NEURAL_VERIFY_FOREIGN_HOST)
          ? 'Location'
          : '',
      ].filter(Boolean);
      if (where.length > 0) {
        add(
          'host.poisoning',
          exchange.label,
          `answered ${exchange.status} and put the foreign host in ${where.join(' and ')}`,
        );
      }
    }

    if (exchange.kind === 'api') {
      // api.origin
      if (
        (exchange.probe === 'cross-site-origin' ||
          exchange.probe === 'cross-site-fetch') &&
        exchange.status !== 403
      ) {
        add(
          'api.origin',
          exchange.label,
          exchange.status === null
            ? 'no response'
            : `answered ${exchange.status} instead of 403`,
        );
      }

      // api.cache
      if (
        (exchange.probe === 'valid' || exchange.probe === 'malformed-query') &&
        exchange.status !== null &&
        exchange.status < 400 &&
        exchange.api?.cache !== 'public' &&
        (cacheable || !/\b(?:private|no-store|no-cache)\b/i.test(cacheControl))
      ) {
        add(
          'api.cache',
          exchange.label,
          `sent ${describe(exchange)}; send "private, no-store", or set "cache": "public" for this endpoint`,
        );
      }

      // api.body-limit
      if (
        exchange.probe === 'oversized' &&
        exchange.status !== null &&
        exchange.status !== 413
      ) {
        add(
          'api.body-limit',
          exchange.label,
          `answered ${exchange.status} instead of 413`,
        );
      }

      // api.rate-limit
      if (
        exchange.probe === 'valid' &&
        UNSAFE_METHODS.has(exchange.method) &&
        RATE_LIMIT_HEADERS.every((name) => !header(exchange, name))
      ) {
        add('api.rate-limit', exchange.label, 'no RateLimit headers');
      }
    }

    // headers.*
    const ordinary =
      (exchange.probe === 'page' || exchange.probe === 'valid') &&
      exchange.status !== null &&
      exchange.status < 400;
    if (
      ordinary &&
      exchange.body.length > 0 &&
      header(exchange, 'x-content-type-options').toLowerCase() !== 'nosniff'
    ) {
      add(
        'headers.nosniff',
        exchange.label,
        'no X-Content-Type-Options: nosniff',
      );
    }
    if (
      options.expectHsts &&
      exchange.probe === 'page' &&
      exchange.status !== null &&
      !header(exchange, 'strict-transport-security')
    ) {
      add('headers.hsts', exchange.label, 'no Strict-Transport-Security');
    }
    if (header(exchange, 'x-powered-by')) {
      add(
        'headers.powered-by',
        exchange.label,
        'sends X-Powered-By, which names the server software',
      );
    }
  }
}

function header(exchange: NeuralExchange, name: string): string {
  const value = exchange.headers[name];
  return Array.isArray(value) ? value.join(', ') : (value ?? '');
}

function describe(exchange: NeuralExchange): string {
  const parts = [
    `Cache-Control "${header(exchange, 'cache-control') || '(none)'}"`,
  ];
  for (const name of ['vercel-cdn-cache-control', 'cdn-cache-control']) {
    const value = header(exchange, name);
    if (value) parts.push(`${name} "${value}"`);
  }
  return parts.join(', ');
}
