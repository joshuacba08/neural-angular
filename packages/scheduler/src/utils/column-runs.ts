/** Columns in a row with the same key, such as the days of a resource. */
export interface ColumnRun<T> {
  key: string;
  first: T;
  /** Index of the first one. */
  start: number;
  /** How many they are. */
  span: number;
}

/** Joins the columns next to each other that have the same key. */
export function columnRuns<T>(
  columns: readonly T[],
  keyOf: (column: T) => string,
): ColumnRun<T>[] {
  const runs: (ColumnRun<T> & { name: string })[] = [];
  columns.forEach((column, start) => {
    const name = keyOf(column);
    const last = runs.at(-1);
    if (last?.name === name) last.span++;
    else
      runs.push({
        key: `${start} ${name}`,
        name,
        first: column,
        start,
        span: 1,
      });
  });
  return runs;
}
