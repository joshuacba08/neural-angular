// The contracts for neural-verify, to check the data of each API answer.
// An application lists its contract files in neural.verify.json instead. This
// example uses the packages of the repository, which are not installed here.
import { registerHooks } from 'node:module';

const api = new URL('../../packages/api/dist/index.js', import.meta.url).href;
const hooks = registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier === '@neuralangular/angular-api' ? api : specifier, context),
});
const [products, store, account] = await Promise.all([
  import('./src/contracts/products.contract.ts'),
  import('./src/contracts/product-store.contract.ts'),
  import('./src/contracts/account.contract.ts'),
]);
hooks.deregister();

export const { getProduct } = products;
export const { listProducts, createProduct } = store;
export const { getAccount } = account;
