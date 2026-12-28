import type { StandardSchemaV1 as Schema } from '@standard-schema/spec';
import type {
  EndpointDefinition,
  EndpointErrorCode,
  EndpointResponse,
} from '../lib/endpoint.js';
import { parseResponse } from '../lib/schema.js';

/** The fields that `HttpTestingController` and `Response` need for an error. */
export interface MockApiError {
  readonly status: number;
  readonly statusText: string;
  readonly body: {
    readonly error: { readonly code: string; readonly message: string };
    readonly requestId: string;
  };
}

/**
 * Return `value` after checking it as the client would check a real answer.
 * The error names the fields that do not match, so use it only in tests.
 */
export function mockResponse<
  const E extends EndpointDefinition & { readonly response: Schema },
>(endpoint: E, value: NoInfer<EndpointResponse<E>>): EndpointResponse<E> {
  try {
    return parseResponse(endpoint, value);
  } catch (cause) {
    throw new Error(
      `[neural-api] The sample for ${endpoint.id} does not match its contract. ${explain(endpoint.response, value)}`,
      { cause },
    );
  }
}

/** Build the answer of the server to a business error declared in `errors`. */
export function mockError<const E extends EndpointDefinition>(
  endpoint: E,
  code: EndpointErrorCode<NoInfer<E>>,
  message = 'Sample error.',
): MockApiError {
  const { errors } = endpoint;
  if (!errors || !Object.hasOwn(errors, code)) {
    throw new Error(
      `[neural-api] ${endpoint.id} does not declare the error "${code}".`,
    );
  }
  return {
    status: errors[code],
    statusText: code,
    body: { error: { code, message }, requestId: 'test-request' },
  };
}

function explain(schema: Schema, value: unknown): string {
  let result: ReturnType<Schema['~standard']['validate']>;
  try {
    result = schema['~standard'].validate(value);
  } catch {
    return 'The schema threw an error.';
  }
  if ('then' in result) {
    void Promise.resolve(result).catch(() => undefined);
    return 'The schema is asynchronous.';
  }
  if (!result.issues) return 'It is not plain JSON, or the schema changes it.';
  return result.issues
    .map(({ message, path = [] }) => {
      const field = path
        .map((part) => String(typeof part === 'object' ? part.key : part))
        .join('.');
      return field ? `${field}: ${message}` : message;
    })
    .join('; ');
}
