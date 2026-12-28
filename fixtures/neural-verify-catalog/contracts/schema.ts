export interface Item {
  id: string;
  price: number;
}

/** The fields that are wrong. */
export function isItem(value: unknown): string[] {
  const { id, price } = (value ?? {}) as Partial<Item>;
  return [
    ...(typeof id === 'string' ? [] : ['id']),
    ...(typeof price === 'number' ? [] : ['price']),
  ];
}

/** Like many validators, it puts the value in the message of an issue. */
export const schema = (check: (value: unknown) => PropertyKey[][]) => ({
  '~standard': {
    version: 1,
    vendor: 'fixture',
    validate: (value: unknown) => {
      const paths = check(value);
      return paths.length
        ? {
            issues: paths.map((path) => ({
              path,
              message: `Unexpected ${JSON.stringify(value)}`,
            })),
          }
        : { value: strip(value) };
    },
  },
});

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  const { id, price } = value as Item;
  return { id, price };
}
