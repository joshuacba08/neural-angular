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
