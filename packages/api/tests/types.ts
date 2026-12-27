// Resolve the package declarations without workspace aliases.
import {
  defineEndpoint,
  buildUrl,
  parseRequest,
  parseResponse,
  type EndpointErrorCode,
  type EndpointInput,
  type EndpointRequest,
  type EndpointResponse,
  type EndpointHandler,
} from '@neuralangular/angular-api';
import * as z from 'zod/mini';

const response = z.strictObject({ id: z.string(), price: z.number() });
const base = {
  id: 'products.get',
  method: 'GET',
  path: '/products/:id',
  response,
} as const;
const params = z.strictObject({ id: z.string() });
const product = defineEndpoint({ ...base, params });
const quantity = z.pipe(
  z.string(),
  z.transform((value: string) => Number(value)),
);
const search = defineEndpoint({
  ...base,
  params,
  query: {
    schema: z.strictObject({
      page: quantity,
      tag: z.optional(z.array(z.string())),
    }),
    fields: { page: 'one', tag: 'many' },
  },
});
const create = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/products',
  body: z.strictObject({ units: quantity }),
  response,
});
const input: EndpointInput<typeof search> = {
  params: { id: '42' },
  query: { page: '2' },
};
const parsed: EndpointRequest<typeof search> = parseRequest(search, {
  params: input.params,
  query: [['page', '2']],
});
const handler: EndpointHandler<typeof create> = async ({ body }) => ({
  id: '42',
  price: body.units * 2,
});
const price: number = parseResponse(product, { id: '42', price: 3 }).price;
const page: number = parsed.query.page;
const write: EndpointInput<typeof create> = { body: { units: '2' } };
const read: EndpointResponse<typeof product> = { id: '42', price: 3 };
buildUrl(search, input);
buildUrl(create);
buildUrl(product, { params: { id: '42' } });
const collection = defineEndpoint({
  ...base,
  path: '/products',
  query: {
    schema: z.strictObject({ q: z.optional(z.string()) }),
    fields: { q: 'one' },
  },
});
buildUrl(collection);
buildUrl(collection, { query: { q: '' } });
// @ts-expect-error Unknown query key.
buildUrl(collection, { query: { other: '' } });
const readBody: EndpointInput<typeof product> = {
  params: { id: '1' },
  // @ts-expect-error A caller cannot send a body on GET.
  body: {},
};
// @ts-expect-error Body is mandatory for this write.
const missingBody: EndpointInput<typeof create> = {};
void [readBody, missingBody];
void [handler, price, page, write, read];

// @ts-expect-error Template variables require a corresponding schema.
defineEndpoint(base);
// @ts-expect-error Renaming the segment leaves an obsolete schema.
defineEndpoint({ ...base, path: '/products/:sku', params });
// @ts-expect-error Each path key is mandatory.
defineEndpoint({ ...base, params: z.object({ id: z.optional(z.string()) }) });
defineEndpoint({
  ...base,
  // @ts-expect-error No keys outside the template.
  params: z.object({ id: z.string(), sku: z.string() }),
});
// @ts-expect-error Wire parameters are strings.
defineEndpoint({ ...base, params: z.object({ id: z.number() }) });
// @ts-expect-error GET cannot declare a body.
defineEndpoint({ ...base, params, body: response });
// @ts-expect-error HEAD cannot declare a body.
defineEndpoint({ ...base, method: 'HEAD', params, body: response });
defineEndpoint({
  ...search,
  // @ts-expect-error Query metadata must include every field, even optional ones.
  query: { schema: search.query.schema, fields: { page: 'one' } },
});
defineEndpoint({
  ...search,
  // @ts-expect-error Scalar metadata cannot describe an array.
  query: { schema: search.query.schema, fields: { page: 'one', tag: 'one' } },
});
// @ts-expect-error Output schema cannot change the wire type.
defineEndpoint({ ...product, response: quantity });
// @ts-expect-error Missing argument.
buildUrl(product);
// @ts-expect-error Missing required key.
buildUrl(product, { params: {} });
// @ts-expect-error Obsolete parameter.
buildUrl(product, { params: { sku: '42' } });
// @ts-expect-error Required query is missing.
buildUrl(search, { params: { id: '42' } });
// @ts-expect-error The caller sends text, not the parsed numeric value.
buildUrl(search, { params: { id: '42' }, query: { page: 2 } });
// @ts-expect-error A string is not an array.
buildUrl(search, { params: { id: '42' }, query: { page: '1', tag: 'red' } });
// @ts-expect-error Unknown data cannot flow into a typed response unchecked.
const untrusted: EndpointResponse<typeof product> = null as unknown;
const wrong: EndpointHandler<typeof product> = () => ({
  id: '42',
  // @ts-expect-error An incorrect handler response must fail at compile time.
  price: '12.50',
});
// @ts-expect-error Parsed body.units is a number, not the wire representation.
const stale: string = parseRequest(create, { body: write.body }).body.units;
// @ts-expect-error A response field must not be inferred as any.
const anyPrice: string = parseResponse(product, read).price;
void [untrusted, wrong, stale, anyPrice];

const remove = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/products/:id',
  params,
  status: 204,
  errors: { in_use: 409 },
});
const removed: void = parseResponse(remove, null);
const code: EndpointErrorCode<typeof remove> = 'in_use';
const noCode: [EndpointErrorCode<typeof product>] extends [never]
  ? true
  : false = true;
// @ts-expect-error A forgotten response schema is not an empty response.
defineEndpoint({ ...base, response: undefined, params });
// @ts-expect-error An empty response cannot declare a schema.
defineEndpoint({ ...base, params, status: 204 });
// @ts-expect-error Only success statuses.
defineEndpoint({ ...base, params, status: 404 });
// @ts-expect-error Only declared codes.
const otherCode: EndpointErrorCode<typeof remove> = 'missing';
void [removed, code, noCode, otherCode];
