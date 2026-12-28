import { defineEndpoint } from '@neuralangular/angular-api';
import { mockError, mockResponse } from '@neuralangular/angular-api/testing';
import * as z from 'zod/mini';

const create = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({ name: z.string() }),
  status: 201,
  response: z.strictObject({ id: z.string(), price: z.number() }),
  errors: { name_taken: 409 },
});
const remove = defineEndpoint({
  id: 'products.clear',
  method: 'DELETE',
  path: '/api/products',
  status: 204,
});

export const price: number = mockResponse(create, { id: '1', price: 2 }).price;
export const status: number = mockError(create, 'name_taken').status;

// @ts-expect-error The price of the contract is a number.
mockResponse(create, { id: '1', price: '2' });
// @ts-expect-error A renamed field needs a new sample.
mockResponse(create, { code: '1', price: 2 });
// @ts-expect-error An operation without a body has no sample.
mockResponse(remove, null);
// @ts-expect-error The contract does not declare this code.
mockError(create, 'name_tken');
// @ts-expect-error The contract declares no errors.
mockError(remove, 'name_taken');
