import { defineEndpoint } from '@neuralangular/angular-api';
import * as z from 'zod/mini';

/** Different for each user, so it never goes in the state of a page. */
export const getAccount = defineEndpoint({
  id: 'account.get',
  method: 'GET',
  path: '/api/account',
  protected: true,
  response: z.strictObject({ owner: z.string(), reference: z.string() }),
});
