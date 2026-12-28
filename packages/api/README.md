# @neuralangular/angular-api

Private workspace package · HU-API-002 to HU-API-008 · ESM and TypeScript declarations.

Define an operation in a shared module. The caller builds a relative URL. The receiver validates the decoded request. Both sides can check that a successful JSON response still matches the contract. The root module has no runtime dependencies on Angular, Node, Express, SSR or a particular validator.

The root, `/server`, `/angular` and `/testing` entries are implemented. This package has not been published. To add it to an existing application, follow [Move an Express route to a typed contract](../../docs/api/migrate-from-express.md). Defining an endpoint does not register an Express route, send a request or enforce authentication.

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
| `mountApi(app, routes, options?)` | Registers each URL template once in an Express application or router. Throws, before registering anything, if two contracts repeat an ID, handle the same method on the same URL, or match the same URLs without one being more specific. `options` are those of `toNeuralNodeHandler` |
| `ApiRoute<E>`, `ApiHandlerOptions<E>`, `ApiHandlerContext<E>`, `ApiRouter` | Types for the route, its options, the handler argument and the Express method that `mountApi` calls |

The other options are those of [`defineNeuralApiRoute`](../ssr/README.md): `timeoutMs`, `rateLimit`, `allowedOrigins`, `trustProxyHeaders` and `onError`. `maxBodyBytes` limits a declared body.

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
| `api.catalog.json` | `version` and, for each operation, `id`, `method`, `path`, `status` and `errors`. No schemas, source paths or code |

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
| `--watch` | Updates the files when a route or a contract changes. After an error it keeps the last valid files |
| `--check` | Writes nothing and fails if the files are out of date |

The command reads the types of the contracts and never runs your files. That needs literal values: do not annotate a route as `ApiRoute` or a contract as `EndpointDefinition`. It writes nothing, and names the files involved, when:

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

The test target builds the package and checks positive and negative type cases against its declarations. It then runs Node tests for the contracts, the runtime import graphs, the server over HTTP and Fetch, the Angular client with `HttpTestingController`, the `neural-api` command and the testing entry. The external check requires npm, tar and Playwright Chromium. It packs the local library, loads the server entry, runs the packed `neural-api`, exercises the same product operation in Node and an Angular AOT application, checks browser inputs and closes its own test processes. It reuses workspace dependencies.

The consumer check needs npm, its registry and Playwright Chromium. It installs the packed library in three new applications outside the workspace: the newest supported versions, the oldest ones, and one without a server. The first two follow the migration guide from Express to the contract and back. Use `node tools/scripts/api-external-consumer-check.mjs --only latest` to run one of them.

[Product fixture](tests/product.ts) · [Type cases](tests/types.ts) · [Runtime tests](tests/contract.test.mjs) · [Server types](tests/server-types.ts) · [Server tests](tests/server.test.mjs) · [Client types](tests/angular-types.ts) · [Client tests](tests/angular.test.mjs) · [Command tests](tests/catalog.test.mjs) · [Testing types](tests/testing-types.ts) · [Testing tests](tests/testing.test.mjs) · [Consumer](../../fixtures/external-angular-api-consumer) · [Architecture decision](../../docs/architecture/angular-api-adr-001.md) · [Scrum](../../docs/scrum/EP-API.md#hu-api-002)
