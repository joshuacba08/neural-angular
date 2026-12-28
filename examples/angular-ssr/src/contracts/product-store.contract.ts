import { defineEndpoint } from '@neuralangular/angular-api';
import * as z from 'zod/mini';
import { getProduct } from './products.contract';

export const listProducts = defineEndpoint({
  id: 'products.list',
  method: 'GET',
  path: '/api/products',
  response: z.array(getProduct.response),
});

export const createProduct = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({
    name: z.string().check(z.trim(), z.minLength(1), z.maxLength(80)),
    price: z.number().check(z.nonnegative(), z.maximum(1_000_000)),
  }),
  status: 201,
  response: getProduct.response,
  errors: { product_name_taken: 409 },
});
