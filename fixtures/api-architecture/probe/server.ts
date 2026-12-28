import express from 'express';
import { randomUUID } from 'node:crypto';
import { decode, parseParams, product } from './contracts.js';

// Express directo. Se inyecta el proveedor para simular datos externos inválidos.
type Read = (
  params: ReturnType<typeof parseParams>,
  signal: AbortSignal,
) => Promise<unknown>;

export function reference(read: Read): express.Express {
  const app = express();
  app.all(product.path, async (req, res) => {
    const requestId = randomUUID();
    const error = (status: number, code: string, message: string) =>
      res.status(status).json({ error: { code, message }, requestId });

    res.set('Cache-Control', 'private, no-store');
    if (req.method !== product.method) {
      res.set('Allow', product.method);
      return error(405, 'method_not_allowed', 'Method not allowed.');
    }
    let params;
    try {
      params = parseParams(req.params);
    } catch {
      return error(400, 'invalid_params', 'Invalid parameters.');
    }

    const controller = new AbortController();
    res.once('close', () => {
      if (!res.writableFinished) controller.abort();
    });
    try {
      const row = await read(params, controller.signal);
      if (controller.signal.aborted) return;
      if (row === undefined)
        return error(404, 'product_not_found', 'Product not found.');
      return res.json(decode(row));
    } catch {
      if (!controller.signal.aborted)
        return error(500, 'internal_error', 'Something went wrong.');
    }
  });
  return app;
}
