// Experimento privado. No exportar estos helpers desde los paquetes publicados.
import type { StandardSchemaV1 as Schema } from '@standard-schema/spec';
import * as z from 'zod/mini';

export type Input<S extends Schema> = Schema.InferInput<S>;
export type Output<S extends Schema> = Schema.InferOutput<S>;

export function parse<S extends Schema>(schema: S, value: unknown): Output<S> {
  const result = schema['~standard'].validate(value);
  if ('then' in result) {
    void Promise.resolve(result).catch(() => undefined);
    throw new Error('async_schema_unsupported');
  }
  if (result.issues) throw new Error('invalid_contract');
  return result.value;
}

export const product = {
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: z.strictObject({ id: z.string().check(z.minLength(1)) }),
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
} as const;

export function url(params: Input<typeof product.params>) {
  return product.path.replace(':id', encodeURIComponent(params.id));
}

export function decode(value: unknown) {
  return parse(product.response, value);
}

export function parseParams(params: unknown) {
  return parse(product.params, params);
}
