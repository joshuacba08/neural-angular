import { httpResource, type HttpResourceOptions } from '@angular/common/http';
import type { Resource, ResourceParamsContext } from '@angular/core';
import type {
  EndpointDefinition,
  EndpointResponse,
  EndpointUrlInput,
} from '../lib/endpoint.js';
import { ContractError } from '../lib/error.js';
import { parseResponse } from '../lib/schema.js';
import { buildUrl } from '../lib/url.js';

/** A resource sends its request whenever a signal changes, so only GET fits. */
export type ReadEndpoint = EndpointDefinition &
  Required<Pick<EndpointDefinition, 'response'>> & { readonly method: 'GET' };

/**
 * The read-only part of `HttpResourceRef`. It has no `set` or `update`: every
 * value comes from a response that matched the contract.
 */
export interface ApiResourceRef<T> extends Resource<T> {
  hasValue(
    this: T extends undefined ? this : never,
  ): this is ApiResourceRef<Exclude<T, undefined>>;
  hasValue(): boolean;
  /** Send the request again and keep the current value meanwhile. */
  reload(): boolean;
  /** Cancel the pending request. Destroying the injector does the same. */
  destroy(): void;
}

export type ApiResourceOptions<E extends EndpointDefinition> = Pick<
  HttpResourceOptions<EndpointResponse<E>, unknown>,
  'injector' | 'equal' | 'debugName'
>;

type InputFn<E extends EndpointDefinition> = (
  context: ResourceParamsContext,
) => EndpointUrlInput<E> | undefined;

/** The input is optional when the contract does not require one. */
export type ApiResourceArgs<E extends EndpointDefinition> =
  {} extends EndpointUrlInput<E>
    ? [input?: InputFn<E>, options?: ApiResourceOptions<E>]
    : [input: InputFn<E>, options?: ApiResourceOptions<E>];

/**
 * Read an operation reactively through the application's `HttpClient`.
 *
 * A signal read by `input` that changes cancels the pending request and sends
 * a new one. Return `undefined` from `input` to stay idle. Call it in an
 * injection context or pass `injector`.
 */
export function apiResource<E extends ReadEndpoint>(
  endpoint: E,
  ...args: ApiResourceArgs<NoInfer<E>>
): ApiResourceRef<EndpointResponse<E> | undefined> {
  // Contracts can reach here from untyped code. Never send a write reactively.
  if (endpoint.method !== 'GET') throw new ContractError('invalid_endpoint');
  const [input, options] = args;
  // The conditional arguments of buildUrl do not resolve for a generic E.
  const encode = buildUrl as (
    endpoint: E,
    input: EndpointUrlInput<E>,
  ) => string;
  return httpResource<EndpointResponse<E>>(
    (context) => {
      const value = input ? input(context) : ({} as EndpointUrlInput<E>);
      if (!value) return undefined;
      const url = encode(endpoint, value);
      // Decided here because Angular 22.0 also copies `no-store` answers into
      // the page, and an application can ask for it in later versions.
      return { url, ...(!endpoint.public && { transferCache: false }) };
    },
    { ...options, parse: (value) => parseResponse(endpoint, value) },
  );
}
