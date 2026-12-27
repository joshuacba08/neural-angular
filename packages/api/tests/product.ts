// A single product contract for the Node and Angular consumers of the tarball.
import * as z from 'zod/mini';
import {
  buildUrl,
  defineEndpoint,
  parseRequest,
  parseResponse,
  type EndpointInput,
} from '@neuralangular/angular-api';

export const product = defineEndpoint({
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

export function url(params: EndpointInput<typeof product>['params']) {
  return buildUrl(product, { params });
}

export function parseParams(params: unknown) {
  return parseRequest(product, { params }).params;
}

export function decode(value: unknown) {
  return parseResponse(product, value);
}
