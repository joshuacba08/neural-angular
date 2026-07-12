import type {
  HttpRequest,
  HttpTransferCacheOptions,
} from '@angular/common/http';
import type { EnvironmentProviders } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
  withNoHttpTransferCache,
  withNoIncrementalHydration,
} from '@angular/platform-browser';

export interface NeuralTransferCacheConfig {
  disabled?: boolean;
  includeHeaders?: string[];
  includeAuthenticatedRequests?: boolean;
  includePostRequests?: boolean;
  filter?: (request: HttpRequest<unknown>) => boolean;
}

export interface NeuralHydrationOptions {
  incremental?: boolean;
  eventReplay?: boolean;
  transferCache?: NeuralTransferCacheConfig;
}

const TRANSFER_CACHE_HEADER_ALLOWLIST = new Set([
  'cache-control',
  'etag',
  'last-modified',
]);

export const NEVER_TRANSFER_HEADERS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
]);

export function provideNeuralHydration(
  options: NeuralHydrationOptions = {},
): EnvironmentProviders {
  const features = [];

  if (options.eventReplay === true) {
    features.push(withEventReplay());
  }

  if (options.incremental === false) {
    features.push(withNoIncrementalHydration());
  }

  if (options.transferCache?.disabled) {
    features.push(withNoHttpTransferCache());
  } else if (options.transferCache) {
    features.push(
      withHttpTransferCacheOptions(
        toAngularTransferCacheOptions(options.transferCache),
      ),
    );
  }

  return provideClientHydration(...features);
}

export function toAngularTransferCacheOptions(
  config: NeuralTransferCacheConfig,
): HttpTransferCacheOptions {
  return {
    includeHeaders: sanitizeTransferCacheHeaders(config.includeHeaders),
    includePostRequests: config.includePostRequests ?? false,
    includeRequestsWithAuthHeaders:
      config.includeAuthenticatedRequests ?? false,
    filter: (request) => {
      if (
        !isPublicTransferCacheMethod(request.method, config.includePostRequests)
      ) {
        return false;
      }

      if (!config.includeAuthenticatedRequests && hasAuthHeaders(request)) {
        return false;
      }

      return config.filter ? config.filter(request) : true;
    },
  };
}

function isPublicTransferCacheMethod(
  method: string,
  includePostRequests: boolean | undefined,
): boolean {
  const normalized = method.toUpperCase();
  return (
    normalized === 'GET' ||
    normalized === 'HEAD' ||
    (includePostRequests === true && normalized === 'POST')
  );
}

function hasAuthHeaders(request: HttpRequest<unknown>): boolean {
  return (
    request.withCredentials ||
    request.headers.has('authorization') ||
    request.headers.has('proxy-authorization') ||
    request.headers.has('cookie') ||
    request.headers.has('x-api-key')
  );
}

export function sanitizeTransferCacheHeaders(
  headers: readonly string[] | undefined,
): string[] | undefined {
  if (!headers) {
    return undefined;
  }

  const normalizedHeaders = [
    ...new Set(headers.map((header) => header.trim()).filter(Boolean)),
  ];
  const deniedHeader = normalizedHeaders.find((header) =>
    NEVER_TRANSFER_HEADERS.has(header.toLowerCase()),
  );

  if (deniedHeader) {
    throw new Error(
      `Neural SSR Transfer Cache cannot include sensitive header "${deniedHeader}".`,
    );
  }

  return normalizedHeaders
    .filter((header) =>
      TRANSFER_CACHE_HEADER_ALLOWLIST.has(header.toLowerCase()),
    )
    .sort((a, b) => a.localeCompare(b));
}
