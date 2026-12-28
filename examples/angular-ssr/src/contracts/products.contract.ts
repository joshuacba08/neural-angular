import {
  defineEndpoint,
  type EndpointResponse,
} from '@neuralangular/angular-api';
import * as z from 'zod/mini';

/** Shared by the server and the browser. Keep server imports out of here. */
export const getProduct = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  public: true,
  params: z.strictObject({ id: z.string().check(z.minLength(1)) }),
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
});

export type Product = EndpointResponse<typeof getProduct>;
