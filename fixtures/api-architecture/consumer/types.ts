import {
  decode,
  parse,
  product,
  url,
  type Input,
  type Output,
} from '@probe/product/contracts';
import * as z from 'zod/mini';

url({ id: '42' });
const renamed = z.strictObject({ sku: z.string() });
// @ts-expect-error A2. El consumidor antiguo conserva id tras renombrar el parámetro.
const stale: Input<typeof renamed> = { id: '42' };
// @ts-expect-error Falta el parámetro requerido.
url({});
// @ts-expect-error El tipo de respuesta se infiere desde el paquete.
const invalid: Output<typeof product.response>['price'] = '12.50';
const price: number = decode({}).price;
// @ts-expect-error Detecta también si la inferencia se degrada a any.
const text: string = decode({}).price;

// La URL transporta texto. El manejador recibe el valor transformado.
const quantity = z.pipe(
  z.string(),
  z.transform((s: string) => Number(s)),
);
const sent: Input<typeof quantity> = '4';
const received: number = parse(quantity, sent);
// @ts-expect-error Una transformación no cambia lo que se debe enviar.
const wrongInput: Input<typeof quantity> = 4;
// @ts-expect-error El resultado ya no es texto.
const wrongOutput: string = parse(quantity, sent);
