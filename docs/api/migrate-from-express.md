# Move an Express route to a typed contract

Experimental. `@neuralangular/angular-api` is not on npm yet, so you install it from this repository.

You will move one route of an Angular and Express application to a contract, add a write, and see how to go back. The public URL does not change at any step, and the other routes stay in Express.

Every step below is run in a new application by `pnpm nx run @neural/angular-api:consumer-check`. The files are in [the test application](../../fixtures/external-angular-api-consumer).

## Install

You need Angular 22, the Express server that `ng new --ssr` creates, and a validator that supports [Standard Schema](https://standardschema.dev/). The examples use Zod Mini.

From this repository, create the package file:

```bash
pnpm nx run @neural/angular-api:build
cd packages/api
npm pack --pack-destination <folder>
```

In your application:

```bash
npm install <folder>/neuralangular-angular-api-0.0.0.tgz @neuralangular/angular-ssr zod
```

An application without a server only needs the first and the last. It can use the root, `/angular` and `/testing` entries.

| Tested              | Oldest  | Newest |
| ------------------- | ------- | ------ |
| Node                | 22.22.3 | 26.3.0 |
| Angular             | 22.0.0  | 22.3.4 |
| Angular CLI and SSR | 22.0.0  | 22.3.2 |
| TypeScript          | 6.0.2   | 6.0.3  |
| Express             | 4.22.2  | 5.3.0  |

Each column was tested as a set, not every combination.

## Before you start

Suppose that this route already works:

```ts
app.use(express.json());

app.get('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (product) res.json(product);
  else res.status(404).json({ message: 'Product not found.' });
});
```

Check these differences, because other programs may call the same URL:

| With the contract                                                                               | What to do                                                                          |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| It owns every method of its URL. The others get 405, even if Express has a route for them below | Move all the methods of a URL together                                              |
| Errors are `{ "error": { "code", "message" }, "requestId" }`                                    | Update callers that read the old error body                                         |
| A result with a wrong type or an undeclared field gets 500. Express sends it                    | Return only the fields of the contract                                              |
| The URL must match exactly. `/api/products/42/` and `/API/products/42` do not                   | Those requests continue to the routes below. Keep the old route while you need them |
| Unknown query parameters get 400                                                                | Declare the ones that you accept                                                    |

## 1. Move one read

Write the contract in a file that both sides can import. Keep server code and secrets out of it.

```ts
// src/contracts/get-product.contract.ts
import { defineEndpoint } from '@neuralangular/angular-api';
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
```

Write the handler. It calls the same function as the old route.

```ts
// src/server/get-product.api.ts
import { defineHandler } from '@neuralangular/angular-api/server';
import { NeuralApiError } from '@neuralangular/angular-ssr/server';
import { getProduct } from '../contracts/get-product.contract';
import { findProduct } from './products';

export const readProduct = defineHandler(getProduct, {
  handler: ({ params }) => {
    const product = findProduct(params.id);
    if (!product) {
      throw new NeuralApiError(404, 'product_not_found', 'Product not found.');
    }
    return product;
  },
});
```

Mount it in `src/server.ts`, above `express.json()`. Leave the old route where it is.

```ts
import { mountApi } from '@neuralangular/angular-api/server';
import { readProduct } from './server/get-product.api';

mountApi(app, [readProduct]);

app.use(express.json());
```

The order of the whole file matters:

1. Middleware for every request, such as headers, logs, CORS and sessions
2. `mountApi`
3. `express.json()` and other body parsers
4. The Express routes that you have not moved, and the old version of the moved ones
5. Static files
6. Angular

`mountApi` reads and limits the body itself. If a parser runs first, a write answers 500 and the console explains the order.

If the old route checks who is calling, move that check too: nothing in the contract does it by itself. Decide who can read each answer:

| The answer               | In the contract   | What happens                                                                                                                                                  |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Needs a signed-in user   | `protected: true` | The server requires [`authenticate` and `authorize`](../../packages/api/README.md#protected-operations). Without a user it answers 401                        |
| Is the same for everyone | `public: true`    | The page hands it to the browser and [caches may keep it](../../packages/api/README.md#public-reads-and-hydration). The handler cannot see cookies or headers |
| Anything else            | Nothing           | Anyone can call it, and it is never stored. **Open is not public:** the answer may still depend on a cookie or a language                                     |

Finally, use the contract in the component:

```ts
readonly product = apiResource(getProduct, () => ({ params: { id: '42' } }));
```

You can do this later. An existing `HttpClient` call keeps working, because the URL and the JSON of a success are the same. When the server renders the page, the component still calls the API over HTTP. To avoid that call, see [Reads while a page renders](../../packages/api/README.md#reads-while-a-page-renders). **Express middleware does not run for those reads.** If one of them depends on middleware, for example to block an IP address or to write an audit log, exclude it.

## 2. Let a command keep the list

With several routes, `neural-api` can write the list. Export each route from a file in `src/server` that ends in `.api.ts`, and replace the manual list:

```ts
import { apiRoutes } from './server/api.generated';

mountApi(app, apiRoutes);
```

```json
{
  "scripts": {
    "prebuild": "neural-api",
    "build": "ng build"
  }
}
```

Run `npx neural-api` once so that the editor finds the file, and commit the two generated files. The [package README](../../packages/api/README.md#generated-registry) explains the options.

To add an operation, add its file. To remove it, delete the file. The next build updates the list. A manual list and a generated one follow the same rules, so you can go back to the manual one at any time.

## 3. Add a write

Declare the body, the status of a success and the errors that the user can solve.

```ts
// src/contracts/create-product.contract.ts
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
```

[The handler](../../fixtures/external-angular-api-consumer/migration/write/src/server/create-product.api.ts) and [the component](../../fixtures/external-angular-api-consumer/migration/write/src/app/app.ts) are in the test application. One call to `apiMutation` sends one request, and nothing repeats it.

**A failed request may have saved the data.** After a network error, a 5xx or a response that does not match the contract, the server may have finished the write. Do not send it again automatically. Read the data first, or tell the user that the result is unknown. There are no idempotency keys.

## 4. Test with the same contract

`/testing` checks your sample data, so a sample cannot stay behind when the contract changes.

```ts
import { mockError, mockResponse } from '@neuralangular/angular-api/testing';

const notebook = mockResponse(getProduct, {
  id: '42',
  name: 'Notebook',
  price: 12.5,
});
http.expectOne('/api/products/42').flush(notebook);

const error = mockError(createProduct, 'product_name_taken');
http
  .expectOne({ method: 'POST', url: '/api/products' })
  .flush(error.body, error);
```

To test a handler, call its `fetch` with a `Request`. This needs no server or port. `ng test` simulates a browser, and server code refuses to run there, so give these tests their own command:

```json
{
  "scripts": {
    "test": "ng test --no-watch",
    "test:server": "vitest run --dir src/server --environment node --globals"
  }
}
```

Exclude them from `ng test` in `angular.json`, in the options of the `test` target. The path is relative to `src`:

```json
{ "exclude": ["server/**"] }
```

See [the component test](../../fixtures/external-angular-api-consumer/migration/write/src/app/app.spec.ts) and [the handler test](../../fixtures/external-angular-api-consumer/migration/write/src/server/create-product.spec.ts).

## 5. Check it in CI

**The generated files.** `npx neural-api --check` fails if someone changed a route and did not commit the list.

**The built server.** `neural-verify` starts it with fake secrets and checks each operation against its contract. This needs the version of `@neuralangular/angular-adapters` from this repository: 0.2.0, the one on npm, does not read the catalog. Create its package file like the one above.

```json
{
  "project": "dist/shop",
  "api": [
    { "path": "/api/products/42" },
    {
      "path": "/api/products",
      "method": "POST",
      "body": { "name": "Lamp", "price": 12.5 }
    }
  ],
  "catalog": {
    "path": "src/server/api.catalog.json",
    "contracts": [
      "src/contracts/get-product.contract.ts",
      "src/contracts/create-product.contract.ts"
    ]
  }
}
```

**A write in `api` runs.** Start the server with a test database and test accounts, never with real services. If that is not possible, leave the write out: the report lists it as omitted. To accept that on purpose, add it to `catalog.skip` with the reason. The [verifier guide](../../packages/adapters/README.md#check-a-typed-api) explains the report.

**A description for other clients.** `npx neural-api --openapi src/openapi.ts` writes an [OpenAPI document](../../packages/api/README.md#openapi). Read its warnings: they name the rules that the server applies and the document cannot express. The descriptions, examples and default values of your schemas become part of the document, so do not keep internal notes in them.

## Go back to Express

While the old route is still below `mountApi`, it answers as soon as the contract route is not mounted.

- **Manual list:** remove the route from the array.
- **Generated list:** delete its `.api.ts` file, or rename it without that suffix, and build again.

The URL is the same and a component that uses `apiResource` keeps working with the JSON of a success. With `createLocalApi`, pages go back to HTTP for that read without more changes. Errors use the old format again, so `toApiError` returns the status but not the code.

An operation that was never an Express route, such as the write above, stops existing. Remove the button that uses it too.

When you no longer need to go back, delete the old route.
