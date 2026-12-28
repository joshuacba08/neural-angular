import type { StandardSchemaV1 as Schema } from '@standard-schema/spec';
import type {
  EndpointDefinition,
  EndpointRequest,
  EndpointResponse,
} from './endpoint.js';
import { ContractError, type ContractErrorCode } from './error.js';
import { checkParams, decodeQuery } from './url.js';

export interface RawRequest {
  readonly params?: unknown;
  /** URLSearchParams or equivalent decoded entries, including duplicate keys. */
  readonly query?: Iterable<readonly [string, string]>;
  readonly body?: unknown;
}

function parse(
  schema: Schema,
  value: unknown,
  code: ContractErrorCode,
): unknown {
  let result: ReturnType<Schema['~standard']['validate']>;
  try {
    result = schema['~standard'].validate(value);
  } catch {
    throw new ContractError(code);
  }
  if (result === null || typeof result !== 'object')
    throw new ContractError(code);
  if ('then' in result) {
    // Avoid an unhandled rejection when a validator unexpectedly returns a promise.
    void Promise.resolve(result).catch(() => undefined);
    throw new ContractError('async_schema_unsupported');
  }
  if (result.issues || !('value' in result)) throw new ContractError(code);
  return result.value;
}

/** Run each declared request validator once, after decoding the transport. */
export function parseRequest<E extends EndpointDefinition>(
  endpoint: E,
  raw: RawRequest,
): EndpointRequest<E> {
  const params = checkParams(endpoint.path, raw.params);
  const query = decodeQuery(endpoint.query, raw.query ?? []);
  if (!endpoint.body && raw.body !== undefined)
    throw new ContractError('invalid_body');
  return {
    ...(endpoint.params && {
      params: parse(endpoint.params, params, 'invalid_params'),
    }),
    ...(endpoint.query && {
      query: parse(endpoint.query.schema, query, 'invalid_query'),
    }),
    ...(endpoint.body && {
      body: parse(endpoint.body, raw.body, 'invalid_body'),
    }),
  } as EndpointRequest<E>;
}

// Compare the wire values, including changes made in place. Canonicalize
// object key order without invoking toJSON or dropping undefined fields.
function snapshot(value: unknown, ancestors = new Set<object>()): string {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    Number.isFinite(value)
  ) {
    return JSON.stringify(value);
  }
  if (
    typeof value !== 'object' ||
    ancestors.has(value) ||
    ('toJSON' in value && typeof value.toJSON === 'function')
  )
    throw new ContractError('invalid_response');
  ancestors.add(value);
  let result: string;
  if (Array.isArray(value)) {
    result =
      '[' +
      Array.from(value, (item) => snapshot(item, ancestors)).join(',') +
      ']';
  } else {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null)
      throw new ContractError('invalid_response');
    const record = value as Record<string, unknown>;
    result =
      '{' +
      Object.keys(record)
        .sort()
        .map(
          (key) => JSON.stringify(key) + ':' + snapshot(record[key], ancestors),
        )
        .join(',') +
      '}';
  }
  ancestors.delete(value);
  return result;
}

/** Reject non-JSON data and schemas that silently change a successful response. */
export function parseResponse<E extends EndpointDefinition>(
  endpoint: E,
  value: unknown,
): EndpointResponse<E> {
  if (!endpoint.response) {
    // HttpClient reports an empty body as null.
    if (value !== undefined && value !== null)
      throw new ContractError('invalid_response');
    return undefined as EndpointResponse<E>;
  }
  try {
    const before = snapshot(value);
    const parsed = parse(endpoint.response, value, 'invalid_response');
    if (snapshot(parsed) !== before)
      throw new ContractError('invalid_response');
    return parsed as EndpointResponse<E>;
  } catch (error) {
    if (error instanceof ContractError) throw error;
    throw new ContractError('invalid_response');
  }
}
