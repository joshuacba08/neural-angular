import { describeNeuralError } from '@neural/angular-ssr/server';
import type { Request, Response } from 'express';
import { createProductSource } from '../server/product-source';
import { productParams, productSchema } from './express-product.schema';

const findProduct = createProductSource();

/** What get-product.api.ts answers, with Express and the shared Zod schemas. */
export async function readProductWithExpress(
  req: Request,
  res: Response,
): Promise<void> {
  const requestId = String(res.locals['neuralRequestId']);
  const fail = (status: number, code: string, message: string) => {
    res.status(status).json({ error: { code, message }, requestId });
  };
  res.set('Cache-Control', 'private, no-store');
  res.set('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.set('Allow', 'GET');
    return fail(405, 'method_not_allowed', 'Method not allowed.');
  }
  const params = productParams.safeParse(req.params);
  if (!params.success) {
    return fail(400, 'invalid_params', 'Invalid parameters.');
  }
  if (Object.keys(req.query).length > 0) {
    return fail(400, 'invalid_query', 'Invalid query.');
  }

  const disconnected = new AbortController();
  res.once('close', () => {
    if (!res.writableFinished) disconnected.abort();
  });
  try {
    const row = await findProduct(params.data.id, disconnected.signal);
    if (!row) return fail(404, 'product_not_found', 'Product not found.');
    const product = productSchema.safeParse(row);
    if (!product.success) throw new Error('invalid_response');
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    res.json(product.data);
  } catch (error) {
    if (disconnected.signal.aborted) return;
    console.error(
      `[express] products ${requestId} failed: ${describeNeuralError(error)}`,
    );
    fail(500, 'internal_error', 'Something went wrong.');
  }
}
