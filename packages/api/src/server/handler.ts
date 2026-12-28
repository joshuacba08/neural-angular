import {
  defineNeuralApiRoute,
  NeuralApiError,
  type NeuralApiCallContext,
  type NeuralApiContext,
  type NeuralApiRoute,
  type NeuralApiRouteOptions,
} from '@neuralangular/angular-ssr/server';
import type {
  EndpointDefinition,
  EndpointErrorCode,
  EndpointRequest,
  EndpointResponse,
} from '../lib/endpoint.js';
import { ContractError } from '../lib/error.js';
import { parseRequest, parseResponse } from '../lib/schema.js';

type MaybePromise<T> = T | Promise<T>;
/** Forces the function that matches the contract. */
type Open = { readonly protected?: undefined };
type Protected = { readonly protected: true };

/** Validated request parts plus the HTTP context of the Neural SSR route. */
export type ApiHandlerContext<E extends EndpointDefinition> =
  EndpointRequest<E> &
    Omit<NeuralApiContext<unknown>, 'body'> & {
      /**
       * Build a declared business error with its status, to be thrown. The
       * caller sees the code and the message.
       */
      error: (code: EndpointErrorCode<E>, message: string) => NeuralApiError;
    };

/** HTTP controls of defineNeuralApiRoute. The contract supplies the rest. */
export interface ApiHandlerOptions<E extends EndpointDefinition> extends Omit<
  NeuralApiRouteOptions<unknown>,
  'name' | 'methods' | 'body' | 'handler'
> {
  /** Larger bodies get 413. Only used when the contract declares a body. */
  maxBodyBytes?: number;
  handler: (
    context: ApiHandlerContext<E>,
  ) => EndpointResponse<E> | Promise<EndpointResponse<E>>;
}

/** What identifies the caller. The input is left out: the caller chooses it. */
export interface ApiAuthenticateContext extends Omit<
  NeuralApiContext<unknown>,
  'body'
> {
  /** What the `session` option of `mountApi` returned for this request. */
  readonly session: unknown;
}

/** The handler context plus what `authenticate` returned for this request. */
export type ProtectedHandlerContext<
  E extends EndpointDefinition,
  Identity extends object,
> = ApiHandlerContext<E> & { identity: Identity };

/** Both functions are required, so "any signed-in user" has to be written. */
export interface ProtectedHandlerOptions<
  E extends EndpointDefinition,
  Identity extends object,
> extends Omit<ApiHandlerOptions<E>, 'handler'> {
  /**
   * Identify the caller, before the input is validated. No identity answers
   * 401. Write it above the other functions so that they know its type.
   */
  authenticate: (
    context: ApiAuthenticateContext,
  ) => MaybePromise<Identity | null | undefined>;
  /**
   * Decide with the identity and the validated input. Anything but `true`
   * answers 403.
   */
  authorize: (
    context: ProtectedHandlerContext<E, Identity>,
  ) => MaybePromise<boolean>;
  handler: (
    context: ProtectedHandlerContext<E, Identity>,
  ) => MaybePromise<EndpointResponse<E>>;
}

export interface ApiCallContext extends NeuralApiCallContext {
  /** Passed to `authenticate`. Only server code can set it. */
  session?: unknown;
}

/** Call `fetch` on Web runtimes, or pass the route to `mountApi`. */
export interface ApiRoute<
  E extends EndpointDefinition = EndpointDefinition,
> extends NeuralApiRoute {
  readonly endpoint: E;
  fetch(request: Request, context?: ApiCallContext): Promise<Response>;
}

/** Bind a contract to its implementation. Input and output are both checked. */
export function defineHandler<const E extends EndpointDefinition & Open>(
  endpoint: E,
  options: ApiHandlerOptions<NoInfer<E>>,
): ApiRoute<E> {
  if (endpoint.protected) {
    throw new Error(
      `[neural-api] ${endpoint.id} is protected. Use defineProtectedHandler.`,
    );
  }
  return createRoute(endpoint, options);
}

/**
 * Like `defineHandler`, for a contract with `protected: true`. The handler
 * only runs for an identified caller that `authorize` accepts.
 */
export function defineProtectedHandler<
  const E extends EndpointDefinition & Protected,
  Identity extends object,
>(
  endpoint: E,
  options: ProtectedHandlerOptions<NoInfer<E>, Identity>,
): ApiRoute<E> {
  const { authenticate, authorize, handler, ...controls } = options;
  const problem = !endpoint.protected
    ? 'is not protected. Add "protected: true" to its contract'
    : typeof authenticate !== 'function' || typeof authorize !== 'function'
      ? 'needs authenticate and authorize'
      : undefined;
  if (problem) throw new Error(`[neural-api] ${endpoint.id} ${problem}.`);

  // Keyed by the request, so a session cannot reach another one.
  const sessions = new WeakMap<Request, unknown>();
  const route = createRoute<E, { identity: Identity }>(endpoint, {
    ...controls,
    identify: async (context) => {
      const session = sessions.get(context.request);
      const identity: unknown = await authenticate({ ...context, session });
      // Not only null: untyped code may return false or an empty ID.
      if (typeof identity !== 'object' || identity === null) {
        throw new NeuralApiError(
          401,
          'unauthenticated',
          'Sign in to continue.',
        );
      }
      return { identity: identity as Identity };
    },
    handler: async (context) => {
      if ((await authorize(context)) !== true) {
        throw new NeuralApiError(403, 'forbidden', 'You do not have access.');
      }
      // The caller already has an answer: a slow policy must not cause a write.
      if (context.signal.aborted) return undefined as EndpointResponse<E>;
      return handler(context);
    },
  });
  return Object.freeze({
    ...route,
    fetch: (request: Request, call: ApiCallContext = {}) => {
      sessions.set(request, call.session);
      return route.fetch(request, call);
    },
  });
}

/** `identify` runs before the input is validated and extends the context. */
function createRoute<E extends EndpointDefinition, Extra = unknown>(
  endpoint: E,
  options: Omit<ApiHandlerOptions<E>, 'handler'> & {
    identify?: (
      context: Omit<NeuralApiContext<unknown>, 'body'>,
    ) => Promise<Extra>;
    handler: (
      context: ApiHandlerContext<E> & Extra,
    ) => MaybePromise<EndpointResponse<E>>;
  },
): ApiRoute<E> {
  const { handler, identify, maxBodyBytes, ...controls } = options;
  const route = defineNeuralApiRoute<unknown>({
    ...controls,
    name: endpoint.id,
    methods: [endpoint.method],
    // Without `parse`, the route only reads and limits the body. The contract
    // validates it below, so the schema runs once.
    body: endpoint.body && { maxBytes: maxBodyBytes },
    handler: async ({ body, ...context }) => {
      // The route has answered 499 and nobody would catch a rejection.
      if (context.signal.aborted) return undefined;
      const extra = (await identify?.(context)) as Extra;
      const input = readRequest(endpoint, context.url, body);
      const result = parseResponse(
        endpoint,
        await handler({
          ...context,
          ...input,
          ...extra,
          error: (code: EndpointErrorCode<E>, message: string) =>
            new NeuralApiError(endpoint.errors![code], code, message),
        }),
      );
      // The route answers undefined with an empty 204.
      return endpoint.response
        ? Response.json(result, { status: endpoint.status ?? 200 })
        : undefined;
    },
  });
  return Object.freeze({ ...route, endpoint });
}

function readRequest<E extends EndpointDefinition>(
  endpoint: E,
  url: URL,
  body: unknown,
): EndpointRequest<E> {
  const params = readParams(endpoint.path, url.pathname);
  try {
    return parseRequest(endpoint, { params, query: url.searchParams, body });
  } catch (error) {
    // Only errors raised here are the caller's fault. A ContractError thrown by
    // the handler or by the response check stays a generic 500.
    if (error instanceof ContractError) {
      switch (error.code) {
        case 'invalid_params':
          throw badRequest(error.code, 'Invalid parameters.', error);
        case 'invalid_query':
          throw badRequest(error.code, 'Invalid query.', error);
        case 'invalid_body':
          throw badRequest(error.code, 'The body is invalid.', error);
      }
    }
    throw error;
  }
}

/** Split before decoding, so an encoded slash stays inside its segment. */
function readParams(
  path: string,
  pathname: string,
): Record<string, string> | undefined {
  const template = path.split('/');
  const segments = pathname.split('/');
  const matches =
    template.length === segments.length &&
    template.every((part, i) => part.startsWith(':') || part === segments[i]);
  if (!matches) throw new NeuralApiError(404, 'not_found', 'Not found.');

  const entries = template.flatMap((part, i) =>
    part.startsWith(':') ? [[part.slice(1), decode(segments[i])]] : [],
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    throw badRequest('invalid_params', 'Invalid parameters.', error);
  }
}

function badRequest(code: string, message: string, cause: unknown) {
  return new NeuralApiError(400, code, message, { cause });
}
