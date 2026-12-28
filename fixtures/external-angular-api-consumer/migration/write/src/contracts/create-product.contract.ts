import { defineEndpoint } from '@neuralangular/angular-api';
import * as z from 'zod/mini';
import { getProduct } from './get-product.contract';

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
