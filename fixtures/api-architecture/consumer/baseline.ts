// Control para la medición. Mismo componente, lectura sin contrato en ejecución.
import type {
  decode as original,
  url as originalUrl,
} from '@probe/product/contracts';
export const url: typeof originalUrl = ({ id }) =>
  '/api/products/' + encodeURIComponent(id);
export const decode: typeof original = (value) =>
  value as ReturnType<typeof original>;
