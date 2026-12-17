/**
 * Compares two cells: numbers and dates by value, and other values as text.
 * Empty cells go last in both directions.
 */
export function compareValues(
  a: unknown,
  b: unknown,
  order: 'asc' | 'desc',
  collator: Intl.Collator,
): number {
  if (a === b) {
    return 0;
  }
  if (a === null || a === undefined) {
    return 1;
  }
  if (b === null || b === undefined) {
    return -1;
  }
  const numeric = (value: unknown) =>
    typeof value === 'number' || value instanceof Date;
  const comparison =
    numeric(a) && numeric(b)
      ? Number(a) - Number(b)
      : collator.compare(String(a), String(b));
  return order === 'asc' ? comparison : -comparison;
}
