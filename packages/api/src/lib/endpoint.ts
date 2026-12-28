import type { StandardSchemaV1 as Schema } from '@standard-schema/spec';
import { ContractError } from './error.js';
import { pathKeys } from './url.js';

const methods = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

/** Preserve the inferred literal type returned by defineEndpoint for consumers. */
export interface EndpointDefinition {
  readonly id: string;
  readonly method: (typeof methods)[number];
  readonly path: string;
  readonly params?: Schema;
  readonly query?: {
    readonly schema: Schema;
    readonly fields: Readonly<Record<string, 'one' | 'many'>>;
  };
  readonly body?: Schema;
  /** The JSON of a success. Leave it out only together with `status: 204`. */
  readonly response?: Schema;
  /** Status of a success. Default 200. */
  readonly status?: 200 | 201 | 202 | 204;
  /** Business errors that a caller can act on: code to 4xx status. */
  readonly errors?: Readonly<Record<string, number>>;
  /**
   * The caller must be identified and allowed. The server then requires
   * `defineProtectedHandler`. The policy itself never goes in the contract.
   */
  readonly protected?: true;
  /**
   * Every caller gets the same answer to the same URL. Only for GET. A page
   * rendered on the server hands it to the browser, and caches may keep it.
   */
  readonly public?: true;
}

type Input<S> = S extends Schema ? Schema.InferInput<S> : never;
type Output<S> = S extends Schema ? Schema.InferOutput<S> : never;
type Query<E> = E extends { query: { schema: infer S } } ? S : never;

type Part<K extends string, T> = [T] extends [never]
  ? { [P in K]?: never }
  : { [P in K]: T };

/** Original strings supplied to the URL encoder, before any transforms. */
export type EndpointUrlInput<E extends EndpointDefinition> = Part<
  'params',
  Input<E['params']>
> &
  ({} extends Input<Query<E>>
    ? { query?: Input<Query<E>> }
    : Part<'query', Input<Query<E>>>);

/** The caller supplies the schema input, including the body when declared. */
export type EndpointInput<E extends EndpointDefinition> = EndpointUrlInput<E> &
  Part<'body', Input<E['body']>>;

/** Values delivered to a handler after validating a request. */
export type EndpointRequest<E extends EndpointDefinition> = Part<
  'params',
  Output<E['params']>
> &
  Part<'query', Output<Query<E>>> &
  Part<'body', Output<E['body']>>;

/** `void` when the operation answers without a body. */
export type EndpointResponse<E extends EndpointDefinition> = E extends {
  response: infer S extends Schema;
}
  ? Output<S>
  : void;

/** The codes declared in `errors`. */
export type EndpointErrorCode<E extends EndpointDefinition> = E extends {
  errors: infer Codes;
}
  ? keyof Codes & string
  : never;

export type EndpointHandler<E extends EndpointDefinition> = (
  request: EndpointRequest<E>,
) => EndpointResponse<E> | Promise<EndpointResponse<E>>;

type PathKeys<P extends string> = P extends `${infer Head}/${infer Tail}`
  ? PathKeys<Head> | PathKeys<Tail>
  : P extends `:${infer Key}`
    ? Key
    : never;

type Same<A, B> = [A, B] extends [B, A] ? true : false;
type ParamCheck<P extends string, S> = [PathKeys<P>] extends [never]
  ? { params?: never }
  : Same<keyof Input<S>, PathKeys<P>> extends true
    ? [Input<S>] extends [Record<PathKeys<P>, string>]
      ? { params: Schema }
      : { params: never }
    : { params: never };

type FieldKinds<T> = {
  [K in keyof T]-?: Exclude<T[K], undefined> extends string
    ? 'one'
    : Exclude<T[K], undefined> extends readonly string[]
      ? 'many'
      : never;
};

type QueryCheck<E> = E extends { query: { fields: infer Fields } }
  ? Same<keyof Fields, keyof Input<Query<E>>> extends true
    ? { query: { fields: FieldKinds<Input<Query<E>>> } }
    : { query: never }
  : unknown;

type Checks<E extends EndpointDefinition> = ParamCheck<E['path'], E['params']> &
  QueryCheck<E> &
  PublicCheck<E> &
  (E['method'] extends 'GET' | 'HEAD' ? { body?: never } : unknown) &
  ResponseCheck<E>;

type PublicCheck<E> = E extends { public: true }
  ? { method: 'GET'; protected?: never }
  : unknown;

// Without a response, 204 is mandatory: a forgotten schema must not compile.
type ResponseCheck<E> = E extends { response: infer S extends Schema }
  ? Same<Input<S>, Output<S>> extends true
    ? { status?: 200 | 201 | 202 }
    : { response: never }
  : { status: 204 };

function validSchema(schema: Schema | undefined): boolean {
  return (
    schema?.['~standard']?.version === 1 &&
    typeof schema['~standard'].validate === 'function'
  );
}

function validResponse({ response, status }: EndpointDefinition): boolean {
  if (response === undefined) return status === 204;
  return (
    validSchema(response) &&
    (status === undefined || [200, 201, 202].includes(status))
  );
}

function validErrors(errors: EndpointDefinition['errors']): boolean {
  if (errors === undefined) return true;
  return (
    errors !== null &&
    typeof errors === 'object' &&
    Object.entries(errors).every(
      ([code, status]) =>
        /^[a-z][a-z0-9_]*$/.test(code) &&
        Number.isInteger(status) &&
        status >= 400 &&
        status < 500,
    )
  );
}

/** Check the declaration without running validators or importing a server runtime. */
export function defineEndpoint<const E extends EndpointDefinition>(
  definition: E & Checks<NoInfer<E>>,
): Readonly<E> {
  const { id, path, method, params, query, body, errors } = definition;
  const keys = pathKeys(path);
  if (
    typeof id !== 'string' ||
    !id.trim() ||
    !methods.includes(method) ||
    !validResponse(definition) ||
    !validErrors(errors) ||
    (definition.protected !== undefined && definition.protected !== true) ||
    (definition.public !== undefined &&
      (definition.public !== true ||
        method !== 'GET' ||
        definition.protected === true)) ||
    (keys.length > 0 ? !validSchema(params) : params !== undefined) ||
    (body !== undefined &&
      (method === 'GET' || method === 'HEAD' || !validSchema(body))) ||
    (query !== undefined &&
      (!validSchema(query?.schema) ||
        !query.fields ||
        typeof query.fields !== 'object' ||
        Array.isArray(query.fields) ||
        Object.entries(query.fields).some(
          ([key, kind]) => !key || (kind !== 'one' && kind !== 'many'),
        )))
  ) {
    throw new ContractError('invalid_endpoint');
  }
  return Object.freeze({
    ...definition,
    ...(query && {
      query: Object.freeze({
        ...query,
        fields: Object.freeze({ ...query.fields }),
      }),
    }),
    ...(errors && { errors: Object.freeze({ ...errors }) }),
  });
}
