// Angular client types against the package declarations.
import { computed, signal, type Signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { defineEndpoint } from '@neuralangular/angular-api';
import {
  apiMutation,
  apiResource,
  toApiError,
  type ApiError,
  type ApiMutation,
  type ApiResourceRef,
} from '@neuralangular/angular-api/angular';
import * as z from 'zod/mini';
import { product } from './product.js';

const list = defineEndpoint({
  id: 'products.list',
  method: 'GET',
  path: '/api/products',
  query: {
    schema: z.strictObject({
      page: z.optional(
        z.pipe(
          z.string(),
          z.transform((value: string) => Number(value)),
        ),
      ),
    }),
    fields: { page: 'one' },
  },
  response: z.array(product.response),
});
const create = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: product.response,
  response: product.response,
});

export class Consumer {
  readonly id = signal<string | undefined>('42');
  readonly item = apiResource(
    product,
    () => {
      const id = this.id();
      return id === undefined ? undefined : { params: { id } };
    },
    { debugName: 'product', equal: (a, b) => a.price === b.price },
  );
  readonly all = apiResource(list);
  readonly paged = apiResource(list, () => ({ query: { page: '2' } }));
  readonly price: Signal<number | undefined> = computed(() =>
    this.item.hasValue() ? this.item.value().price : undefined,
  );
  readonly failure = computed(() => toApiError(this.item.error()));

  status(error: ApiError): number | string | undefined {
    switch (error.kind) {
      case 'http':
        return error.code ?? error.status;
      case 'contract':
        return error.code;
      case 'network':
      case 'unexpected':
        return error.kind;
    }
  }

  misuse(): void {
    // @ts-expect-error The value is undefined until the first response.
    void this.item.value().price;
    // @ts-expect-error A response field must not be inferred as any.
    if (this.item.hasValue()) this.item.value().price satisfies string;
    // @ts-expect-error A local write would skip the contract.
    this.item.set(undefined);
    // @ts-expect-error The input is mandatory when the path has parameters.
    apiResource(product);
    // @ts-expect-error Obsolete parameter.
    apiResource(product, () => ({ params: { sku: '42' } }));
    // @ts-expect-error The caller sends text, not the transformed number.
    apiResource(list, () => ({ query: { page: 2 } }));
    // @ts-expect-error A resource must not trigger writes.
    apiResource(create);
  }
}
// Encapsulated, but still backed by the Angular resource.
export const compatible = (): ApiResourceRef<unknown> => httpResource(() => '');

const remove = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/api/products/:id',
  params: product.params,
  status: 204,
  errors: { in_use: 409, locked: 423 },
});
const ping = defineEndpoint({
  id: 'ping',
  method: 'POST',
  path: '/ping',
  status: 204,
});

export class Writer {
  readonly create = apiMutation(create);
  readonly remove: ApiMutation<typeof remove> = apiMutation(remove);
  readonly ping = apiMutation(ping);

  async save(): Promise<string> {
    await this.ping();
    const nothing: void = await this.remove({ params: { id: '42' } });
    void nothing;
    const body = { id: '1', name: 'Pen', price: 2 };
    return (await this.create({ body })).name;
  }

  describe(caught: unknown): string {
    const error = toApiError(caught, remove);
    switch (error?.kind) {
      case 'domain': {
        const code: 'in_use' | 'locked' = error.code;
        return code;
      }
      case 'http':
        return error.code ?? String(error.status);
      default:
        return error?.kind ?? 'none';
    }
  }

  misuse(): void {
    // @ts-expect-error The body is mandatory.
    void this.create();
    // @ts-expect-error The price must be a number.
    void this.create({ body: { id: '1', name: 'Pen', price: '2' } });
    // @ts-expect-error Obsolete parameter.
    void this.remove({ params: { sku: '42' } });
    // @ts-expect-error A read is not a mutation.
    apiMutation(product);
    // @ts-expect-error A read must have a value.
    apiResource(defineEndpoint({ ...ping, method: 'GET' }));
    // @ts-expect-error Without the contract there are no domain errors.
    if (toApiError(null)?.kind === 'domain') return;
  }
}
