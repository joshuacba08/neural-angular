import { defineProtectedHandler } from '@neuralangular/angular-api/server';
import { getAccount } from '../contracts/account.contract';

/** Demo sessions. A real one is random, expires and is kept in a store. */
const sessions = new Map([
  ['ada-session', { owner: 'Ada', reference: 'account-of-ada' }],
  ['bob-session', { owner: 'Bob', reference: 'account-of-bob' }],
]);

export const readAccount = defineProtectedHandler(getAccount, {
  authenticate: ({ request }) => {
    const cookies = request.headers.get('cookie') ?? '';
    return sessions.get(
      /(?:^|;\s*)demo_session=([\w-]+)/.exec(cookies)?.[1] ?? '',
    );
  },
  authorize: () => true,
  handler: ({ identity }) => identity,
});
