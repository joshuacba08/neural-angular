import { NeuralApiError } from '@neural/angular-ssr/server';
import { defineHandler } from '@neuralangular/angular-api/server';
import { getProduct } from '../contracts/products.contract';
import { createProductSource } from './product-source';

const findProduct = createProductSource();

export const readProduct = defineHandler(getProduct, {
  handler: async ({ params, signal }) => {
    const product = await findProduct(params.id, signal);
    if (!product) {
      throw new NeuralApiError(404, 'product_not_found', 'Product not found.');
    }
    return product;
  },
});
