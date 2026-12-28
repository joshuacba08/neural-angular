import { writeProduct } from './create-product.api';

const send = (body: unknown) =>
  writeProduct.fetch(
    new Request('http://localhost/api/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );

describe('writeProduct', () => {
  it('saves a product once per name', async () => {
    expect((await send({ name: 'Eraser', price: 1 })).status).toBe(201);
    expect((await send({ name: 'Eraser', price: 1 })).status).toBe(409);
  });

  it('rejects an invalid price', async () => {
    expect((await send({ name: 'Ruler', price: -1 })).status).toBe(400);
  });
});
