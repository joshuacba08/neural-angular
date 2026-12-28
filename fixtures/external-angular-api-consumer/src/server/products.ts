export interface Row {
  id: string;
  name: string;
  price: number;
}

const rows = new Map<string, Row>([
  ['42', { id: '42', name: 'Notebook', price: 12.5 }],
  // A supplier that sends text where the type promises a number.
  ['broken', JSON.parse('{"id":"broken","name":"Pen","price":"1.50"}')],
]);

let finds = 0;

export const countFinds = () => finds;
export function findProduct(id: string): Row | undefined {
  finds += 1;
  return rows.get(id);
}
export const countProducts = () => rows.size;
export const nameExists = (name: string) =>
  [...rows.values()].some((row) => row.name === name);

export function addProduct(product: Omit<Row, 'id'>): Row {
  const row = { id: String(100 + rows.size), ...product };
  rows.set(row.id, row);
  return row;
}
