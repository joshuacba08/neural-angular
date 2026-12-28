import * as z from 'zod/mini';

// The same rules as products.contract.ts, shared without the API package.
export const productParams = z.strictObject({
  id: z.string().check(z.minLength(1)),
});
export const productSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  price: z.number().check(z.nonnegative()),
});
