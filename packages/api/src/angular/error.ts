import { HttpErrorResponse } from '@angular/common/http';
import type { EndpointDefinition, EndpointErrorCode } from '../lib/endpoint.js';
import { ContractError, type ContractErrorCode } from '../lib/error.js';

/** What a component needs to tell apart. The original error keeps the rest. */
export type ApiError<Code extends string = never> =
  /** A business error declared by the contract. Needs the second argument. */
  | ([Code] extends [never]
      ? never
      : {
          readonly kind: 'domain';
          readonly status: number;
          readonly code: Code;
          readonly message?: string;
          readonly requestId?: string;
        })
  /** The input or a successful response does not match the contract. */
  | { readonly kind: 'contract'; readonly code: ContractErrorCode }
  /** The server answered with any other error. The fields come from its JSON body. */
  | {
      readonly kind: 'http';
      readonly status: number;
      readonly code?: string;
      readonly message?: string;
      readonly requestId?: string;
    }
  /** There was no response: offline, blocked, or timed out in the client. */
  | { readonly kind: 'network' }
  /** Anything else, such as an exception in an interceptor. */
  | { readonly kind: 'unexpected' };

/**
 * Classify `resource.error()` or an error caught from `apiMutation` or
 * `HttpClient`. Pass the contract to tell its declared errors apart.
 */
export function toApiError(error: unknown): ApiError | undefined;
export function toApiError<E extends EndpointDefinition>(
  error: unknown,
  endpoint: E,
): ApiError<EndpointErrorCode<E>> | undefined;
export function toApiError(
  error: unknown,
  endpoint?: EndpointDefinition,
): ApiError<string> | undefined {
  if (error === undefined || error === null) return undefined;
  if (error instanceof ContractError)
    return { kind: 'contract', code: error.code };
  if (!(error instanceof HttpErrorResponse)) return { kind: 'unexpected' };
  if (error.status === 0) return { kind: 'network' };
  // Angular reports a 2xx whose body is not JSON as an error, for example when
  // the HTML fallback answers an API URL.
  if (error.status < 300) return { kind: 'contract', code: 'invalid_response' };

  const body = record(error.error);
  const detail = record(body['error']);
  const { status } = error;
  const code = detail['code'];
  const rest = {
    status,
    ...text('message', detail['message']),
    ...text('requestId', body['requestId']),
  };
  const errors = endpoint?.errors;
  if (errors && typeof code === 'string' && errors[code] === status) {
    return { kind: 'domain', code, ...rest };
  }
  return { kind: 'http', ...text('code', code), ...rest };
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function text<K extends string>(key: K, value: unknown) {
  return (typeof value === 'string' ? { [key]: value } : {}) as {
    [P in K]?: string;
  };
}
