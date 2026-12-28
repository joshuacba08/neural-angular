import { isPlatformServer } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  assertNotInReactiveContext,
  inject,
  Injector,
  PLATFORM_ID,
} from '@angular/core';
import type {
  EndpointDefinition,
  EndpointInput,
  EndpointResponse,
} from '../lib/endpoint.js';
import { ContractError } from '../lib/error.js';
import { parseResponse } from '../lib/schema.js';
import { buildUrl } from '../lib/url.js';

const writes = ['POST', 'PUT', 'PATCH', 'DELETE'] as const;

export type WriteEndpoint = EndpointDefinition & {
  readonly method: (typeof writes)[number];
};

/** Each call sends one request. The input is optional when nothing is required. */
export type ApiMutation<E extends EndpointDefinition> = (
  ...args: {} extends EndpointInput<E>
    ? [input?: EndpointInput<E>]
    : [input: EndpointInput<E>]
) => Promise<EndpointResponse<E>>;

export interface ApiMutationOptions {
  /** Required outside an injection context. */
  injector?: Injector;
}

/**
 * Prepare a write through the application's `HttpClient`. Nothing is sent
 * until the returned function is called, and each call sends one request: it
 * never retries, and destroying the component does not cancel it.
 *
 * Call it from a user action. It throws inside a template, `computed` or
 * `effect`, which can run again, and during server rendering, which the browser
 * would repeat.
 */
export function apiMutation<E extends WriteEndpoint>(
  endpoint: E,
  options: ApiMutationOptions = {},
): ApiMutation<E> {
  // Contracts can reach here from untyped code.
  if (!writes.includes(endpoint.method))
    throw new ContractError('invalid_endpoint');
  const injector = options.injector ?? inject(Injector);
  const http = injector.get(HttpClient);
  const onServer = isPlatformServer(injector.get(PLATFORM_ID));

  return (input?: EndpointInput<E>) => {
    assertNotInReactiveContext(apiMutation);
    if (onServer) {
      throw new Error(
        `[neural-api] ${endpoint.id} was called while rendering on the ` +
          'server. Send it from a user action.',
      );
    }
    return send(http, endpoint, input);
  };
}

async function send<E extends EndpointDefinition>(
  http: HttpClient,
  endpoint: E,
  input: EndpointInput<E> | undefined,
): Promise<EndpointResponse<E>> {
  // The conditional arguments of buildUrl do not resolve for a generic E.
  const encode = buildUrl as (endpoint: E, input?: EndpointInput<E>) => string;
  const url = encode(endpoint, input);
  const body = input?.body as unknown;
  const value = await new Promise<unknown>((resolve, reject) => {
    http
      .request<unknown>(endpoint.method, url, {
        ...(body !== undefined && {
          // HttpClient sends a string as text/plain and null as no body.
          body:
            typeof body === 'object' && body !== null
              ? body
              : JSON.stringify(body),
          headers: { 'Content-Type': 'application/json' },
        }),
      })
      .subscribe({
        next: resolve,
        error: reject,
        // Only matters when an interceptor completes without a response.
        complete: () => reject(new Error('The request had no response.')),
      });
  });
  return parseResponse(endpoint, value);
}
