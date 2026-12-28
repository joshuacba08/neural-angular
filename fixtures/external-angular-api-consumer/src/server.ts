import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { countFinds, countProducts, findProduct } from './server/products';

const browserDistFolder = join(import.meta.dirname, '../browser');
const app = express();
const angularApp = new AngularNodeAppEngine({ allowedHosts: ['localhost'] });

let reads = 0;

app.use((req, res, next) => {
  res.set('X-Shop', 'middleware');
  if (req.path.startsWith('/api/products/')) reads += 1;
  next();
});

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ products: countProducts(), reads, finds: countFinds() });
});

app.post('/api/feedback', (req, res) => {
  res.status(202).json({ received: req.body.text });
});

app.get('/api/products/:id', (req, res) => {
  res.set('X-Handled-By', 'express');
  const product = findProduct(req.params.id);
  if (product) res.json(product);
  else res.status(404).json({ message: 'Product not found.' });
});

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
