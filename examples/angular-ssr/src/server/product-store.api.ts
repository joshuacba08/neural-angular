import { defineHandler } from '@neuralangular/angular-api/server';
import {
  createProduct,
  listProducts,
} from '../contracts/product-store.contract';
import type { Product } from '../contracts/products.contract';

const MAX_PRODUCTS = 100;

// Lives in this process and starts empty. It is separate from the read-only
// samples in product-source.ts, so writes never change them.
const products: Product[] = [];
let lastId = 0;

export const readProducts = defineHandler(listProducts, {
  handler: () => products,
});

export const writeProduct = defineHandler(createProduct, {
  maxBodyBytes: 1_000,
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: ({ body, error }) => {
    if (products.some(({ name }) => name === body.name)) {
      throw error('product_name_taken', 'This name is already in use.');
    }
    const product = { id: `new-${++lastId}`, ...body };
    products.push(product);
    if (products.length > MAX_PRODUCTS) products.shift();
    return product;
  },
});
