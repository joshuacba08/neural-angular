import {
  defineNeuralApiRoute,
  NeuralApiError,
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

/** Call `fetch` on Web runtimes, or pass the route to `mountApi`. */
export interface ApiRoute<
  E extends EndpointDefinition = EndpointDefinition,
> extends NeuralApiRoute {
  readonly endpoint: E;
}

/** Bind a contract to its implementation. Input and output are both checked. */
export function defineHandler<const E extends EndpointDefinition>(
  endpoint: E,
  options: ApiHandlerOptions<NoInfer<E>>,
): ApiRoute<E> {
  const { handler, maxBodyBytes, ...controls } = options;
  const route = defineNeuralApiRoute<unknown>({
    ...controls,
    name: endpoint.id,
    methods: [endpoint.method],
    // Without `parse`, the route only reads and limits the body. The contract
    // validates it below, so the schema runs once.
    body: endpoint.body && { maxBytes: maxBodyBytes },
    handler: async ({ body, ...context }) => {
      const input = readRequest(endpoint, context.url, body);
      const result = parseResponse(
        endpoint,
        await handler({
          ...context,
          ...input,
          error: (code, message) =>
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
