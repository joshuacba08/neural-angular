import type { EndpointDefinition, EndpointUrlInput } from './endpoint.js';
import { ContractError } from './error.js';

export function pathKeys(path: string): string[] {
  if (path === '/') return [];
  if (typeof path !== 'string' || !path.startsWith('/'))
    throw new ContractError('invalid_path');
  const keys = new Set<string>();
  for (const segment of path.slice(1).split('/')) {
    if (/^:[a-zA-Z_][a-zA-Z_0-9]*$/.test(segment)) {
      const name = segment.slice(1);
      if (keys.has(name)) throw new ContractError('invalid_path');
      keys.add(name);
    } else if (
      !/^[a-zA-Z0-9._~-]+$/.test(segment) ||
      segment === '.' ||
      segment === '..'
    ) {
      throw new ContractError('invalid_path');
    }
  }
  return [...keys];
}

function isRecord(input: unknown): input is Record<string, unknown> {
  if (!input || typeof input !== 'object') return false;
  const proto = Object.getPrototypeOf(input);
  return proto === Object.prototype || proto === null;
}

/** Both local URL creation and request parsing use decoded segment values. */
export function checkParams(
  path: string,
  params: unknown,
): Record<string, string> {
  const keys = pathKeys(path);
  if (!keys.length && params === undefined) return {};
  if (!isRecord(params) || Object.keys(params).length !== keys.length) {
    throw new ContractError('invalid_params');
  }
  for (const key of keys) {
    const value = params[key];
    if (
      !Object.hasOwn(params, key) ||
      !validText(value) ||
      !value ||
      value === '.' ||
      value === '..'
    ) {
      throw new ContractError('invalid_params');
    }
  }
  return params as Record<string, string>;
}

type Query = EndpointDefinition['query'];

function validText(value: unknown): value is string {
  return typeof value === 'string' && !/[\uD800-\uDFFF]/u.test(value);
}

function kind(query: Query, key: string) {
  if (!query || !Object.hasOwn(query.fields, key))
    throw new ContractError('invalid_query');
  return query.fields[key];
}

function encodeQuery(query: Query, values: unknown): string {
  if (values === undefined) return '';
  if (!isRecord(values)) throw new ContractError('invalid_query');
  const pairs = new URLSearchParams();
  for (const key of Object.keys(values).sort()) {
    const many = kind(query, key) === 'many';
    const value = values[key];
    if (value === undefined) continue;
    if (many !== Array.isArray(value)) throw new ContractError('invalid_query');
    for (const item of Array.isArray(value) ? value : [value]) {
      if (!validText(item)) throw new ContractError('invalid_query');
      pairs.append(key, item);
    }
  }
  return pairs.toString();
}

/** Preserve multiplicity even with one occurrence. Never overwrite repeated scalars. */
export function decodeQuery(
  query: Query,
  pairs: Iterable<readonly [string, string]>,
) {
  const result: Record<string, string | string[]> = Object.create(null);
  for (const [key, value] of pairs) {
    if (!validText(key) || !validText(value))
      throw new ContractError('invalid_query');
    if (kind(query, key) === 'many') {
      const list = (result[key] ??= []);
      if (Array.isArray(list)) list.push(value);
    } else {
      if (Object.hasOwn(result, key)) throw new ContractError('invalid_query');
      result[key] = value;
    }
  }
  return result;
}

/** Build a same-origin path. Only the receiving side runs input transformations. */
export function buildUrl<E extends EndpointDefinition>(
  endpoint: E,
  ...args: {} extends EndpointUrlInput<NoInfer<E>>
    ? [input?: EndpointUrlInput<NoInfer<E>>]
    : [input: EndpointUrlInput<NoInfer<E>>]
): string {
  const input = args[0];
  const values = checkParams(endpoint.path, input?.params);
  const path = endpoint.path.replace(
    /:([a-zA-Z_][a-zA-Z_0-9]*)/g,
    (_, key: string) => encodeURIComponent(values[key]),
  );
  const query = encodeQuery(endpoint.query, input?.query);
  return query ? path + '?' + query : path;
}
