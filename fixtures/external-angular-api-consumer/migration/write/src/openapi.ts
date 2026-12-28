import { createOpenApi } from '@neuralangular/angular-api/openapi';
import * as z from 'zod/mini';
import { createProduct } from './contracts/create-product.contract';
import { getProduct } from './contracts/get-product.contract';

export default createOpenApi([getProduct, createProduct], {
  info: { title: 'Shop', version: '1.0.0' },
  toJsonSchema: (schema, io) => z.toJSONSchema(schema, { io }),
});
