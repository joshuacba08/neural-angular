import { defineHandler } from '@neuralangular/angular-api/server';
import { createProduct } from '../contracts/create-product.contract';
import { addProduct, nameExists } from './products';

export const writeProduct = defineHandler(createProduct, {
  maxBodyBytes: 1_000,
  handler: ({ body, error }) => {
    if (nameExists(body.name)) {
      throw error('product_name_taken', 'This name is already in use.');
    }
    return addProduct(body);
  },
});
