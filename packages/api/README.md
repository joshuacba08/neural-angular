# @neuralangular/angular-api

Private workspace package · HU-API-002 to HU-API-013 · ESM and TypeScript declarations.

Define an operation in a shared module. The caller builds a relative URL. The receiver validates the decoded request. Both sides can check that a successful JSON response still matches the contract. The root module has no runtime dependencies on Angular, Node, Express, SSR or a particular validator.

The root, `/server`, `/angular`, `/ssr`, `/openapi` and `/testing` entries are implemented. This package has not been published. To add it to an existing application, follow [Move an Express route to a typed contract](../../docs/api/migrate-from-express.md). Defining an endpoint does not register an Express route, send a request or identify the caller. For accounts and permissions, see [Protected operations](#protected-operations).

## Requirements and defaults

| Entry | Needs |
| --- | --- |
| Root and `/testing` | A validator with [Standard Schema](https://standardschema.dev/) V1 that answers without promises |
| `/angular` | Angular 22 and RxJS 7.4 or later |
| `/server` | `@neuralangular/angular-ssr` 0.3 or 0.4. Express 4 or 5 only for `mountApi` |
| `/ssr` | Angular 22 with server rendering, and `/server` |
| `/openapi` | A validator that converts its schemas to JSON Schema 2020-12, or a function that does |
| `neural-api` | Node 22.22.3 or later and TypeScript 6.0 |

The browser code is ESM and has no Node dependency. The [migration guide](../../docs/api/migrate-from-express.md#install) lists the exact versions that were tested, and the [release evaluation](../../docs/architecture/angular-api-release-evaluation.md) says what can still change.

What happens if you write nothing:

| Behavior | Default | Change it with |
| --- | --- | --- |
| Status of a success | 200 | `status` in the contract: 201, 202 or 204 |
| Who can call an operation | Anyone | `protected: true` in the contract |
| Cache of a success | `private, no-store` | `public: true` in the contract, and `cacheControl` in the handler |
| Cache of an error | `private, no-store` | It cannot be changed |
| Body size | 100 000 bytes, then 413 | `maxBodyBytes` in the handler |
| Time limit | 60 seconds, then 504 | `timeoutMs` in the handler |
| Number of requests | No limit | `rateLimit` in the handler |
| Writes from another website | 403 | `allowedOrigins` in the handler |
| CORS headers | None | Express middleware |
| Retries, in the server and in Angular | None | `reload()` for reads |
| Reads while a page renders | Over HTTP | [`createLocalApi` and `provideLocalApi`](#reads-while-a-page-renders) |

## A product contract

The examples below form one TypeScript module. They use Zod Mini as a development dependency. Applications can choose a synchronous Standard Schema V1 provider. Keep schemas and contracts free of server imports and secrets.

```ts
import {
  buildUrl,
  defineEndpoint,
  parseRequest,
  parseResponse,
  type EndpointHandler,
  type EndpointInput,
  type EndpointResponse,
} from '@neuralangular/angular-api';
import * as z from 'zod/mini';

export const getProduct = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: z.strictObject({ id: z.string().check(z.minLength(1)) }),
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
});

export const productUrl = buildUrl(getProduct, { params: { id: 'a/b' } });
// /api/products/a%2Fb

export type Product = EndpointResponse<typeof getProduct>;

export const readProduct: EndpointHandler<typeof getProduct> = ({
  params,
}) => ({
  id: params.id,
  name: 'Notebook',
  price: 12.5,
});

export async function example(params: unknown): Promise<Product> {
  const request = parseRequest(getProduct, { params });
  const result = await readProduct(request);
  return parseResponse(getProduct, result);
}
```

Use `typeof getProduct` to retain the literal method, path and exact schemas. Avoid widening the constant to `EndpointDefinition`. On the client, pass the decoded success payload as `unknown` to `parseResponse`. Handle HTTP errors separately. A typed function signature alone cannot validate external data.

## Query strings and input transformations

```ts
export const listProducts = defineEndpoint({
  id: 'products.list',
  method: 'GET',
  path: '/api/products',
  query: {
    fields: { page: 'one', tag: 'many', q: 'one' },
    schema: z.strictObject({
      page: z.pipe(
        z.string().check(z.regex(/^[1-9][0-9]*$/)),
        z.transform((value: string) => Number(value)),
      ),
      tag: z.optional(z.array(z.string())),
      q: z.optional(z.string()),
    }),
  },
  response: z.array(getProduct.response),
});

const input: EndpointInput<typeof listProducts> = {
  query: { tag: ['red', 'light blue'], q: '', page: '2' },
};
export const listUrl = buildUrl(listProducts, input);
// /api/products?page=2&q=&tag=red&tag=light+blue

const request = parseRequest(listProducts, {
  query: new URL(listUrl, 'https://example.test').searchParams,
});
export const page: number = request.query.page;
```

Standard Schema exposes types and a validation function. It does not require runtime introspection of object fields. The explicit `fields` map tells the decoder how to reconstruct one value or a list before running the schema. TypeScript checks that its keys and cardinalities match the schema input.

| Input | URL and receiver behavior |
| --- | --- |
| Static path | Use `/` or slash-separated nonempty segments of ASCII letters, digits, `.`, `_`, `~` or `-`. No origin, query, fragment, wildcard, trailing slash, backslash or navigation segment |
| Path variables | A complete segment `:name` starting with a letter or underscore, followed by letters, digits or underscores. Names must be unique and match required string inputs exactly |
| Segment value | Supply raw text. Reject empty strings, `.`, `..` and malformed Unicode. Encode once with `encodeURIComponent`. For instance `a b` becomes `a%20b` and literal `%2F` becomes `%252F` |
| `one` | One string, including the empty string. Duplicate entries are rejected, even when identical |
| `many` | An array of strings. Repeat the key in array order. A single occurrence decodes as a one-element array |
| Missing value | Omit `undefined` and empty arrays. A required field omitted this way will fail at the receiving schema. Make fields optional or supply a schema default if absence is meaningful |
| Query order | Sort keys using JavaScript string order. Use `URLSearchParams` encoding. Spaces become `+` and literal plus signs become `%2B`. Unknown keys are rejected |
| Body | GET and HEAD cannot declare a body. POST, PUT, PATCH and DELETE may declare a schema. Pass already decoded JSON to `parseRequest`. An undeclared body is rejected |

## Writes, success status and business errors

```ts
export const createProduct = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({
    name: z.string().check(z.trim(), z.minLength(1)),
    price: z.number().check(z.nonnegative()),
  }),
  status: 201,
  response: getProduct.response,
  errors: { product_name_taken: 409 },
});

export const removeProduct = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/api/products/:id',
  params: getProduct.params,
  status: 204,
});
```

| Field | Rule |
| --- | --- |
| `status` | Status of a success: 200 by default, 201 or 202 with a `response` |
| `status: 204` without `response` | The operation answers without a body. Both are needed, so a forgotten schema does not compile. The result type is `void` |
| `errors` | Business errors that the caller can act on, from code to 4xx status. Codes use lowercase letters, digits and underscores. Invalid input, origin, size and rate limit errors belong to the server and are not declared |
| `protected: true` | The caller must be identified and allowed. The server then needs [`defineProtectedHandler`](#protected-operations). Leave it out for an open operation |
| `public: true` | Every caller gets the same answer to the same URL. Only for GET, and never together with `protected`. A rendered page [hands it to the browser](#public-reads-and-hydration), and caches may keep it. An operation with neither mark is open, but its answers stay private |

## Server

`@neuralangular/angular-api/server` binds a contract to its implementation and mounts it in Express. It needs `@neuralangular/angular-ssr`, an optional peer dependency that the root entry does not use. Import it only from server code.

```ts
import { defineHandler, mountApi } from '@neuralangular/angular-api/server';
import { NeuralApiError } from '@neuralangular/angular-ssr/server';
import express from 'express';

export const productRoute = defineHandler(getProduct, {
  timeoutMs: 5_000,
  handler: ({ params }) => {
    if (params.id !== '42') {
      throw new NeuralApiError(404, 'product_not_found', 'Product not found.');
    }
    return { id: params.id, name: 'Notebook', price: 12.5 };
  },
});

export const app = express();
// Before express.json() and before the Angular fallback.
mountApi(app, [productRoute]);

const names = new Set<string>();
export const createRoute = defineHandler(createProduct, {
  maxBodyBytes: 1_000,
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: ({ body, error }) => {
    if (names.has(body.name)) {
      throw error('product_name_taken', 'This name is already in use.');
    }
    names.add(body.name);
    return { id: String(names.size), ...body };
  },
});
```

| Export | Contract |
| --- | --- |
| `defineHandler(endpoint, options)` | Returns a route with `fetch(request)` for Web runtimes. The handler receives the validated `params`, `query` and `body`, plus `request`, `url`, `requestId`, `clientIp`, `signal` and `error`. Its result is checked before it is sent with the declared status |
| `defineProtectedHandler(endpoint, options)` | The same for a contract with `protected: true`. It also needs [`authenticate` and `authorize`](#protected-operations) |
| `mountApi(app, routes, options?)` | Registers each URL template once in an Express application or router. Throws, before registering anything, if two contracts repeat an ID, handle the same method on the same URL, or match the same URLs without one being more specific. `options` are those of `toNeuralNodeHandler`, plus [`session`](#protected-operations) |
| `ApiRoute<E>`, `ApiHandlerOptions<E>`, `ApiHandlerContext<E>`, `ApiMountOptions`, `ApiRouter` | Types for the route, its options, the handler argument, the mount options and the Express method that `mountApi` calls |
| `ProtectedHandlerOptions<E, Identity>`, `ProtectedHandlerContext<E, Identity>`, `ApiAuthenticateContext`, `ApiCallContext` | Types for a protected operation: its options, the argument of `authorize` and `handler`, the argument of `authenticate`, and the second argument of `route.fetch` |

The other options are those of [`defineNeuralApiRoute`](../ssr/README.md): `timeoutMs`, `rateLimit`, `allowedOrigins`, `trustProxyHeaders` and `onError`. `maxBodyBytes` limits a declared body. `cacheControl` replaces the cache policy of a [public read](#public-reads-and-hydration).

| Request | Response |
| --- | --- |
| Invalid path value, query or body | 400 with `invalid_params`, `invalid_query` or `invalid_body`. The handler does not run |
| `throw error(code, message)` | The status declared for that code, with the code and message. Other codes do not compile |
| `NeuralApiError` thrown by the handler | Its status, code and message |
| JSON syntax error, another content type, too many bytes, another origin, or over the rate limit | 400 `invalid_json`, 415, 413, 403, or 429 with `Retry-After`. The handler does not run |
| Result that does not match the contract, or any other error | Generic 500 `internal_error` with a `requestId`. The log has the contract ID, the request ID and the error, never the rejected payload |
| Undeclared method, including HEAD and OPTIONS | 405 with every method declared for that URL in `Allow` |
| Another path | `mountApi` leaves it to the next Express handler. A direct `fetch` answers 404 `not_found` |
| Body parser mounted first | 500, and the console explains the mount order |

The result is checked after the handler runs. A 500 caused by an incompatible result does not mean that nothing was written.

URLs match exactly. Unlike a default Express route, `/API/products/42` and `/api/products/42/` do not match `/api/products/:id`. Templates that differ only in parameter names are the same URL. A static segment such as `/api/products/latest` wins over `:id` in any array order. It also decides the allowed methods for that URL.

Import `NeuralApiError` from the same copy of `@neuralangular/angular-ssr/server` that this package resolves. SSR recognizes it with `instanceof`, so an error from a second copy becomes a 500.

### Protected operations

Mark the contract. It is shared with the browser, so it only says that the operation is protected. The rules stay on the server.

```ts
import { defineProtectedHandler } from '@neuralangular/angular-api/server';

export const getOrder = defineEndpoint({
  id: 'orders.get',
  method: 'GET',
  path: '/api/orders/:id',
  params: getProduct.params,
  protected: true,
  response: z.strictObject({ id: z.string(), total: z.number() }),
  errors: { order_not_found: 404 },
});

interface User {
  id: string;
  organization: string;
  roles: string[];
}
declare function findUser(cookie: string | null): Promise<User | null>;
declare function findOrder(
  filter: { id: string; organization: string },
): Promise<{ id: string; total: number } | undefined>;

export const orderRoute = defineProtectedHandler(getOrder, {
  authenticate: ({ request }) => findUser(request.headers.get('cookie')),
  authorize: ({ identity }) => identity.roles.includes('orders'),
  handler: async ({ identity, params, error }) => {
    const { organization } = identity;
    const order = await findOrder({ id: params.id, organization });
    if (!order) throw error('order_not_found', 'Order not found.');
    return order;
  },
});
```

| Option | Contract |
| --- | --- |
| `authenticate` | Finds out who is calling, with your own sessions or tokens. Receives `request`, `url`, `requestId`, `clientIp`, `signal` and `session`, not the input. Returns an object, or nothing for an anonymous caller |
| `authorize` | Decides whether that caller can use the operation. Receives the same context as the handler, plus `identity`. Only `true` allows it. To accept every signed-in user, write `() => true` |

`authorize` cannot know who owns a record that has not been read. Filter by `identity` in the query, as above. Never take the user or the organization from the input.

| Situation | Response. The handler does not run |
| --- | --- |
| `authenticate` returns nothing, or something that is not an object | 401 `unauthenticated` |
| `authorize` returns anything but `true` | 403 `forbidden` |
| Either one throws `NeuralApiError`, or `authorize` throws `error(code, message)` | That status and code. Use it to add a `WWW-Authenticate` header or to answer 404 when the existence of a record is private |
| Either one throws anything else, for example because the session store is down | Generic 500, and the error goes to `onError` |
| The policy ends after the timeout or after the client leaves | 504 or 499 |

A protected contract without both functions does not compile. In untyped code it throws when the server starts. So does a policy on a contract without `protected: true`.

**Sessions from Express middleware.** Passport and similar libraries leave the user on the Express request. Hand it over when you mount the API:

```js
app.use(sessionMiddleware);
mountApi(app, apiRoutes, { session: (req) => req.user });

// In the route
authenticate: ({ session }) => session,
```

`session` has the type `unknown`, so check it or cast it. It works for each request and only `authenticate` receives it. Without Express, pass it as `route.fetch(request, { session })`.

**Order of a request**

1. Your Express middleware, including CORS and sessions
2. Method: 405
3. Origin of a write: 403 `forbidden_origin`
4. Quota: 429
5. Size, content type and JSON syntax of the body: 413, 415 or 400
6. `authenticate`: 401
7. Path values, query and body against the contract: 400
8. `authorize`: 403
9. The handler, and the check of its result

- The quota runs first so that it also protects your session store. It counts by IP unless you set `rateLimit.key`, which cannot see the identity. Do not use a header or cookie that nobody has verified as the key: the caller could change it to get a new quota. Limits per user belong in `authorize` or the handler.
- An anonymous caller does not learn whether the input matches the contract, only whether it is JSON of an accepted size.
- The origin check stops other websites from writing with the cookies of a user. It does not identify anyone, and a program outside a browser passes it.
- CORS decides which websites can read an answer in a browser. It is not a permission. The package sends no CORS headers and answers 405 to `OPTIONS`, so handle it in middleware, and add the trusted sites to `allowedOrigins` for writes.

In Angular, 401 and 403 arrive as `kind: 'http'`. Their `code` tells a missing permission (`forbidden`) from a rejected origin (`forbidden_origin`). The component decides whether to send the user to sign in. While a page renders on the server, `HttpClient` does not forward the user's cookies, so a protected read over HTTP gets 401. [Reads inside the server](#reads-while-a-page-renders) do have them.

### Generated registry

`mountApi` accepts any array, so you can keep the list by hand. To avoid a second list, let `neural-api` write it.

1. Export each route from a file that ends in `.api.ts` inside `src/server`, at any depth.
2. Run `neural-api`. It needs TypeScript, which every Angular project has.
3. Mount the result:

```js
import { apiRoutes } from './server/api.generated';

mountApi(app, apiRoutes);
```

The command writes two files in `src/server`. Commit both, so a review shows each change to the public API.

| File | Content |
| --- | --- |
| `api.generated.ts` | Imports every route. Server only |
| `api.catalog.json` | `version` and, for each operation, `id`, `method`, `path`, `status`, `errors`, `protected` and `public`. No schemas, source paths or code |

Angular CLI has no step before a build, so add it to the scripts. With Nx, make it a target that `build` and `serve` depend on, as in the [SSR example](../../examples/angular-ssr/project.json).

```json
{
  "scripts": {
    "prebuild": "neural-api",
    "build": "ng build",
    "api:watch": "neural-api --watch"
  }
}
```

Keep `api:watch` running next to `ng serve`.

| Option | Use |
| --- | --- |
| `--project <file>` | `tsconfig.app.json` by default. Only files included there are found |
| `--root <directory>` | Where to search and write, relative to the project file. `src/server` by default |
| `--openapi <module>` | Also writes [`openapi.json`](#openapi). Runs that module |
| `--watch` | Updates the files when a route or a contract changes. After an error it keeps the last valid files |
| `--check` | Writes nothing and fails if the files are out of date |

The command reads the types of the contracts and never runs your routes. That needs literal values: do not annotate a route as `ApiRoute` or a contract as `EndpointDefinition`. It writes nothing, and names the files involved, when:

- two routes conflict, with the same rules as `mountApi`
- a path is invalid
- the type of an export is unknown or does not keep the literal values
- an `.api.ts` file exports no route.

Other exports are ignored, including an array of routes. A `defineHandler` outside `.api.ts` files is not found.

## Angular client

`@neuralangular/angular-api/angular` reads a contract from a component. It needs Angular 22, an optional peer dependency that the other entries do not use.

```ts
import { Component, computed, signal } from '@angular/core';
import { apiResource, toApiError } from '@neuralangular/angular-api/angular';

@Component({
  selector: 'app-product',
  template: `
    @if (failure(); as error) {
      @if (error.kind === 'http' && error.status === 404) {
        <p>This product does not exist.</p>
      } @else {
        <p>The product could not be loaded.</p>
        <button (click)="product.reload()">Try again</button>
      }
    } @else if (product.hasValue()) {
      <p>{{ product.value().name }} · {{ product.value().price }}</p>
    } @else {
      <p>Loading…</p>
    }
  `,
})
export class ProductComponent {
  readonly id = signal('42');
  readonly product = apiResource(getProduct, () => ({
    params: { id: this.id() },
  }));
  readonly failure = computed(() => toApiError(this.product.error()));
}
```

`apiResource(endpoint, input, options?)` wraps [`httpResource`](https://angular.dev/guide/http/http-resource), so requests go through the application's `HttpClient` and its interceptors. Provide the client as usual with `provideHttpClient`.

| Situation | Behavior |
| --- | --- |
| A signal read by `input` changes | Cancels the pending request, clears the value and sends a new request |
| `input` returns `undefined` | Stays idle and sends nothing. `input` can be omitted when the contract requires no input |
| `reload()` | Repeats the request and keeps the current value until it finishes |
| The component is destroyed, or `destroy()` is called | Cancels the pending request |
| A response does not match the contract | Enters the error state. The value is never exposed |
| The contract is not a GET, or has no `response` | Does not compile, and throws `invalid_endpoint` in untyped code |

The resource is read-only: it has no `set` or `update`. As in any Angular resource, `value()` throws in the error state, so check `hasValue()` or the error first. `options` accepts `injector`, `equal` and `debugName`. Set headers, credentials and another API origin in an interceptor.

`toApiError(error)` classifies `resource.error()` or an error caught from `HttpClient`.

| `kind` | Meaning |
| --- | --- |
| `domain` | A business error declared in `errors`, with its `status`, `code`, `message` and `requestId`. Only when you pass the contract |
| `contract` | `code` is a `ContractErrorCode`: an invalid input that was never sent, or a successful response with the wrong shape. Includes a 200 with HTML, which usually means that the page fallback answered an API URL |
| `http` | Any other error answer: `status`, plus `code`, `message` and `requestId` when the body has the Neural error format |
| `network` | No response: offline, blocked or timed out in the client |
| `unexpected` | Any other exception, for example from an interceptor |

### Writes

```ts
import { apiMutation } from '@neuralangular/angular-api/angular';

@Component({
  selector: 'app-new-product',
  template: `
    <form (submit)="save($event, name.value, price.valueAsNumber)">
      <input #name aria-label="Name" />
      <input #price type="number" aria-label="Price" />
      <button [disabled]="pending()">Save</button>
    </form>
    <p role="status">{{ message() }}</p>
  `,
})
export class NewProductComponent {
  private readonly create = apiMutation(createProduct);
  readonly pending = signal(false);
  readonly message = signal('');

  async save(event: Event, name: string, price: number): Promise<void> {
    event.preventDefault();
    this.pending.set(true);
    try {
      const product = await this.create({ body: { name, price } });
      this.message.set(product.name + ' was saved.');
    } catch (caught) {
      const error = toApiError(caught, createProduct);
      this.message.set(
        error?.kind === 'domain'
          ? 'Another product has this name.'
          : error?.kind === 'http' && error.code === 'invalid_body'
            ? 'Check the name and the price.'
            : 'We could not confirm the save.',
      );
    } finally {
      this.pending.set(false);
    }
  }
}
```

`apiMutation(endpoint, options?)` returns a function. Create it in an injection context or pass `injector`. Nothing is sent until you call the function, and each call sends one request through the application's `HttpClient`.

| Situation | Behavior |
| --- | --- |
| Called in a template, `computed` or `effect` | Throws without sending, because Angular can run them again |
| Called during server rendering | Throws without sending, because the browser would send it again |
| The request fails | Rejects with the original error. It is never retried. An interceptor of yours that retries also applies here, so limit it to reads |
| The component is destroyed | The request continues. Cancelling would not undo the write |
| Invalid path or query value | Rejects without sending. The body is checked on the server |
| Called twice | Sends twice. Disable the button while the call is pending |

Pass the contract to `toApiError(error, endpoint)` to get `kind: 'domain'` with the declared codes as its type. After `network`, `contract` or a 5xx, the server may have written already. Read the data again before offering to repeat the write.

To show an error next to each field, run `createProduct.body` in the form. It is a Standard Schema.

## Reads while a page renders

When Angular renders a page on the server, `apiResource` calls the same server over HTTP. These two additions answer the read inside the process. Components and the browser code do not change.

```js
// src/server.ts
import { createLocalApi, mountApi } from '@neuralangular/angular-api/server';

mountApi(app, apiRoutes, { session: (req) => req.user });
const localApi = createLocalApi(apiRoutes);

// In the handler that renders the pages
angularApp.handle(
  req,
  localApi({ session: req.user, clientIp: req.socket.remoteAddress }),
);
```

```ts
// src/app/app.config.server.ts, which extends the configuration that has provideHttpClient
import { provideLocalApi } from '@neuralangular/angular-api/ssr';

export const localProviders = [provideLocalApi()];
```

If you already pass a request context to Angular, combine both: `{ ...mine, ...localApi(call) }`.

**Do not import your routes in the Angular configuration.** Angular CLI builds it and `server.ts` as separate bundles. The routes would exist twice, each copy with its own quotas, connections and data in memory.

A read is answered inside the process when all of this is true. Otherwise it uses HTTP, as before.

| Condition | Otherwise |
| --- | --- |
| The page is rendered for a request, and `server.ts` passes `localApi(...)` | A prerendered page has no request |
| A GET with JSON, to the same origin as the page | Writes, other formats and other servers use HTTP |
| Its URL belongs to a registered operation | Express routes use HTTP |
| Its ID is not in `createLocalApi(routes, { exclude: ['orders.get'] })` | Exclude an operation that needs Express middleware. An unknown ID throws |

**Express middleware does not run**, neither for the request nor for the response. If it blocks an IP address, checks a token or writes an audit log for the API, exclude those operations or move the check to the contract. The page request has already gone through the middleware of the pages.

Everything else is the same as in a request from the browser:

- The interceptors of `HttpClient` run, and then the whole route: quota, identity, validation, permission, handler, timeout and check of the result. Each one runs once.
- The route receives the cookies, `Accept-Language`, `User-Agent`, `X-Forwarded-For` and `X-Real-IP` of the page, and the headers of the read. It does not receive `Authorization` from the page. Pass `clientIp`, or callers without a trusted proxy share one quota.
- An error reaches the component as usual. It is never tried again over HTTP.
- The read is cancelled when the component, the page or the client goes away.

A page that reads a protected operation this way gets `Cache-Control: private, no-store`, and its shared cache headers are removed. Do not replace them later, for example in Express or in a CDN rule: the HTML now has data of one user.

The browser repeats the read when the page starts, unless the contract is [public](#public-reads-and-hydration).

| Export | Contract |
| --- | --- |
| `createLocalApi(routes, { exclude? })` from `/server` | Returns a function. Call it for each page with `session`, `clientIp`, `requestId` or `signal` |
| `provideLocalApi()` from `/ssr` | Replaces the last step of `HttpClient` on the server. Requests that stay on HTTP use `fetch`, also if the application chose `withXhr` |
| `LocalApiContext`, `LocalApiOptions`, `LocalApiRead` | Types of the above |

## Public reads and hydration

Without more information, the browser asks again for what the server has just rendered. Mark the contract when its answer is the same for everyone:

```ts
export const getOffer = defineEndpoint({
  id: 'offers.get',
  method: 'GET',
  path: '/api/offers/:id',
  params: z.strictObject({ id: z.string() }),
  public: true,
  response: z.strictObject({ id: z.string(), price: z.number() }),
});
```

With `provideClientHydration()`, the page then carries the answer and `apiResource` starts with it. This is the HTTP Transfer Cache of Angular: do not turn it off with `withNoHttpTransferCache`. It also works when the server reads over HTTP.

| Read | In the page state | Browser at start |
| --- | --- | --- |
| `public: true`, success | Yes | Does not ask |
| `public: true`, error | No | Asks again |
| Open or `protected` | Never, whatever the application configures in Angular | Asks again. Until the answer arrives, the resource has no value |

- **The answer can only depend on the URL.** Angular finds it by method and URL, with its query. The handler receives a request without headers and without `clientIp`, so a cookie or a language read by mistake is missing for everyone instead of leaking. Put a language, a currency or a tenant in `params` or `query`. The rate limit still knows the caller.
- **Caches may keep it.** A success gets `Cache-Control: public, max-age=0, must-revalidate`, so browsers and CDNs check it before each use. Write another policy in `defineHandler(getOffer, { cacheControl: 'public, max-age=60', handler })`. With a `max-age`, `reload()` can get the browser's stored copy. Errors are always `private, no-store`.
- **The data is as old as the page.** If a CDN keeps the HTML for an hour, the browser starts with data from up to an hour ago, the same that the HTML shows. Give the page a policy that suits its data.
- **Only for the start.** Once the page is stable, Angular stops using the copy. Another product, a later visit to the same one or `reload()` sends a request.

[`neural-verify`](../adapters/README.md#check-a-typed-api) reads `public` and `protected` from `api.catalog.json`, and checks each operation of the built server.

## OpenAPI

`createOpenApi` describes the contracts as an OpenAPI 3.1 document, for clients that are not in TypeScript and for tools that read it.

```js
// src/openapi.ts
import { createOpenApi } from '@neuralangular/angular-api/openapi';
import * as z from 'zod/mini';
import { createProduct } from './contracts/create-product.contract';
import { getProduct } from './contracts/get-product.contract';

export default createOpenApi([getProduct, createProduct], {
  info: { title: 'Shop', version: '1.0.0' },
  toJsonSchema: (schema, io) => z.toJSONSchema(schema, { io }),
});
```

```bash
neural-api --openapi src/openapi.ts
```

The command writes `src/server/openapi.json`. Commit it, so a review shows each change, and run the same command with `--check` in CI. If you use Prettier, ignore the file. The command fails if the document and the routes do not have the same operations. It runs `src/openapi.ts`, so import only contracts there.

| Option | Use |
| --- | --- |
| `info` | `title` and `version` of your API |
| `servers` | Its URLs, if you want to give them |
| `securitySchemes` | How to sign in, such as `{ session: { type: 'apiKey', in: 'cookie', name: 'session' } }`. Protected operations accept any of them |
| `toJsonSchema` | Converts one schema. Zod Mini needs it. Leave it out if your validator implements [Standard JSON Schema](https://standardschema.dev/json-schema), as Zod does |

For each operation, the document has the parameters, the body before any transform, the success, the declared errors and the 400, 401 and 403 that apply. `default` stands for the other errors.

**Some rules have no equivalent in JSON Schema.** The command prints each one, and `createOpenApi` returns them in `problems`:

```text
[neural-api] openapi.json: products.create, body.name: a change before the checks, such as a trim, is not described
```

| Case | In the document |
| --- | --- |
| The converter refuses the schema, such as a date or `z.custom` | No schema, and a description that says so |
| A custom check, a trim, a transform or `catch` of Zod | The rest of the schema. The server can refuse or change a value that the document accepts |
| A rule between query or path fields | Each field by itself |
| A protected operation without `securitySchemes` | 401 and 403, without how to sign in |

The second row is only detected in Zod 4 schemas. With another validator, compare the document with your contracts. The titles, descriptions, examples and default values of your schemas are included, so keep internal notes out of them.

## Testing

`@neuralangular/angular-api/testing` checks sample data with the contract. It has no dependencies on Angular, Node or a test runner, and the other entries do not import it.

```ts
import { mockError, mockResponse } from '@neuralangular/angular-api/testing';

export const notebook = mockResponse(getProduct, {
  id: '42',
  name: 'Notebook',
  price: 12.5,
});
export const taken = mockError(createProduct, 'product_name_taken');
```

| Export | Behavior |
| --- | --- |
| `mockResponse(endpoint, value)` | Returns the value if the client would accept it. Otherwise throws and names the operation and the fields. The message can repeat what the schema says about the value, so use it only in tests |
| `mockError(endpoint, code, message?)` | Returns `status`, `statusText` and `body` as the server sends a declared error. Other codes do not compile |
| `MockApiError` | Type of that result |

With `HttpTestingController`, use `flush(notebook)` and `flush(taken.body, taken)`. With Playwright, use `route.fulfill({ json: notebook })` and `route.fulfill({ status: taken.status, json: taken.body })`.

To test a handler, call `route.fetch(new Request(url))`. `ng test` simulates a browser and server code refuses to run there. The [guide](../../docs/api/migrate-from-express.md#4-test-with-the-same-contract) shows a separate command.

## Public surface

These are the exports of the root entry.

| Export | Contract |
| --- | --- |
| `defineEndpoint(definition)` | Validate metadata and return a shallow frozen copy. Query metadata is copied and frozen too. Schemas remain owned by the caller |
| `buildUrl(endpoint, input?)` | Accept path and query values before transformations. Check transport shape and encode. Domain validation runs at the receiver. Send the body separately |
| `parseRequest(endpoint, raw)` | Receive decoded params, iterable query pairs and decoded body. Use `URLSearchParams` directly to preserve repeated keys. Run each declared schema once |
| `parseResponse(endpoint, value)` | Validate a JSON success value. Reject non-JSON values and changes to the data, including silent key stripping, coercion, trimming and array reordering |
| `EndpointDefinition`, `RawRequest` | Structural constraints for definitions and decoded transport inputs |
| `EndpointUrlInput<E>`, `EndpointInput<E>` | Caller types before transforms, respectively without and with the body |
| `EndpointRequest<E>` | Handler input after transformations. Each declared part uses the corresponding schema output |
| `EndpointResponse<E>`, `EndpointHandler<E>` | Successful payload, `void` without a `response`, and synchronous or asynchronous handler signature. The handler type supplies no HTTP runtime |
| `EndpointErrorCode<E>` | Union of the codes declared in `errors` |
| `ContractError`, `ContractErrorCode` | Stable local error codes. Errors carry no payload, validator issue details or HTTP status |

A validator may transform request data. For responses, input and output must be mutually assignable. The runtime compares canonical JSON values before and after validation, preserving object key independence and array order. This requires two traversals and sorting object keys. Use plain JSON DTOs. Project private fields out of database objects before validating them. Use strict object schemas at every boundary. The library cannot infer which additional fields an arbitrary validator deliberately accepts.

### Errors

| Code | Meaning |
| --- | --- |
| `invalid_endpoint`, `invalid_path` | Invalid configuration or URL template |
| `invalid_params`, `invalid_query`, `invalid_body` | Transport shape or validation failure in the named request part |
| `invalid_response` | Invalid JSON data, schema mismatch or a validator changing the response |
| `async_schema_unsupported` | A validator returned a promise. Use synchronous schemas and run asynchronous business checks in the handler |

The [server entry](#server) owns status codes, request IDs, size limits, cancellation and access policies. Do not treat an invalid server response as a caller error.

## Verify locally

Run from the workspace root after installing the locked dependencies. The Nx project uses the internal scope `@neural/`. Application imports use `@neuralangular/`.

```bash
pnpm nx run @neural/angular-api:build
pnpm nx run @neural/angular-api:typecheck
pnpm nx run @neural/angular-api:test
pnpm nx run @neural/angular-api:external-check
pnpm nx run @neural/angular-api:consumer-check
```

The test target builds the package and checks positive and negative type cases against its declarations. It then runs Node tests for the contracts, the runtime import graphs, the server over HTTP and Fetch, the access policies, the reads inside the server compared with HTTP, what a page hands to the browser, the Angular client with `HttpTestingController`, the `neural-api` command, the OpenAPI document and the testing entry. An independent validator checks that document. The external check requires npm, tar and Playwright Chromium. It packs the local library, loads the server entry, runs the packed `neural-api`, exercises the same product operation in Node and an Angular AOT application, checks browser inputs and closes its own test processes. It reuses workspace dependencies.

The consumer check needs npm, its registry and Playwright Chromium. It installs the packed library in three new applications outside the workspace: the newest supported versions, the oldest ones, and one without a server. The first two follow the migration guide from Express to the contract and back. Use `node tools/scripts/api-external-consumer-check.mjs --only latest` to run one of them.

[Product fixture](tests/product.ts) · [Type cases](tests/types.ts) · [Runtime tests](tests/contract.test.mjs) · [Server types](tests/server-types.ts) · [Server tests](tests/server.test.mjs) · [Access tests](tests/access.test.mjs) · [Server rendering tests](tests/ssr.test.mjs) · [Client types](tests/angular-types.ts) · [Client tests](tests/angular.test.mjs) · [Command tests](tests/catalog.test.mjs) · [OpenAPI tests](tests/openapi.test.mjs) · [Testing types](tests/testing-types.ts) · [Testing tests](tests/testing.test.mjs) · [Consumer](../../fixtures/external-angular-api-consumer) · [Architecture decision](../../docs/architecture/angular-api-adr-001.md) · [Scrum](../../docs/scrum/EP-API.md#hu-api-002)
