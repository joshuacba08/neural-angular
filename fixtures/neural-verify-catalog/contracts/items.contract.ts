// A contract like those of the API package, with a schema written by hand.
import { isItem, schema, type Item } from './schema';

export const listItems = {
  id: 'items.list',
  method: 'GET',
  path: '/api/items',
  response: schema((value: unknown) =>
    Array.isArray(value)
      ? value.flatMap((item, i) => isItem(item).map((key) => [i, key]))
      : [[]],
  ),
} as const;

export const getItem = {
  id: 'items.get',
  method: 'GET',
  path: '/api/items/:id',
  response: schema((value: unknown) => isItem(value).map((key) => [key])),
} as const;

export const createItem = {
  id: 'items.create',
  method: 'POST',
  path: '/api/items',
  status: 201,
  response: getItem.response,
} as const;

export const removeItem = {
  id: 'items.remove',
  method: 'DELETE',
  path: '/api/items/:id',
  status: 204,
} as const;

export const account = {
  id: 'account.get',
  method: 'GET',
  path: '/api/account',
  protected: true,
  response: getItem.response,
} as const;

export const search = {
  id: 'items.search',
  method: 'GET',
  path: '/api/search',
  response: listItems.response,
} as const;

export type { Item };
