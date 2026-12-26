import type { NChartsMessages } from './i18n/charts-messages.js';
import { N_CHART_MARKS_ID } from './option-builders.js';
import type { NChartOption } from './types.js';

/** A row of the table: a category with a value of each series. */
export interface NChartTableRow {
  label: string;
  values: (string | null)[];
  /** Where each value is in the chart. */
  points: ({ seriesIndex: number; dataIndex: number } | null)[];
}

export interface NChartTable {
  /** Header of the first column. */
  corner: string;
  columns: string[];
  rows: NChartTableRow[];
}

type Item = Record<string, unknown>;

/** Longer tables are summarized. */
const MAX_ROWS = 200;

const listOf = (value: unknown): Item[] =>
  (Array.isArray(value) ? value : [value]).filter((item): item is Item => !!item && typeof item === 'object');

const isObject = (value: unknown): value is Item =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const valueOf = (item: unknown): unknown => (isObject(item) ? item['value'] : item);

/**
 * Reads the data of an option as a table, for screen readers and for the keyboard.
 * Returns `null` if it does not know the type of chart.
 */
export function readChartTable(
  option: NChartOption,
  messages: NChartsMessages,
  formatValue: (value: number) => string,
  formatDate: (value: string | number) => string,
): NChartTable | null {
  const source = option as Item;
  const all = listOf(source['series']);
  const series = all
    .map((item, index) => ({ item, index, data: Array.isArray(item['data']) ? item['data'] : [] }))
    .filter(({ item, data }) => item['id'] !== N_CHART_MARKS_ID && data.length > 0);
  if (series.length === 0) return null;

  const write = (value: unknown): string | null => {
    if (value === null || value === undefined || value === '-') return null;
    if (Array.isArray(value)) return value.map((part) => write(part) ?? '–').join(', ');
    return typeof value === 'number'
      ? Number.isNaN(value) ? null : formatValue(value)
      : String(value);
  };
  const columns = series.map(
    ({ item }, i) => String(item['name'] ?? '') || (series.length > 1 ? `${messages.value} ${i + 1}` : messages.value),
  );
  const rows = new Map<string, NChartTableRow>();
  const add = (key: string, label: string, column: number, value: unknown, dataIndex: number) => {
    let row = rows.get(key);
    if (!row) {
      row = { label, values: columns.map(() => null), points: columns.map(() => null) };
      rows.set(key, row);
    }
    row.values[column] = write(value);
    if (row.values[column] !== null) {
      row.points[column] = { seriesIndex: series[column].index, dataIndex };
    }
  };

  const types = new Set(series.map(({ item }) => item['type']));
  const only = (...allowed: string[]) => [...types].every((type) => allowed.includes(String(type)));

  if (only('radar')) return readRadar(source, series, messages, write);

  if (only('pie', 'funnel', 'gauge', 'treemap', 'sunburst')) {
    series.forEach(({ data }, column) =>
      data.forEach((item, i) => {
        const name = isObject(item) ? String(item['name'] ?? '') : '';
        add(`${i}:${name}`, name || String(i + 1), column, valueOf(item), i);
      }),
    );
  } else if (only('line', 'bar', 'scatter', 'effectScatter', 'candlestick', 'heatmap', 'boxplot')) {
    const xAxes = listOf(source['xAxis'] ?? source['angleAxis']);
    const yAxes = listOf(source['yAxis'] ?? source['radiusAxis']);
    const isCategory = (axis: Item | undefined) =>
      axis?.['type'] === 'category' || Array.isArray(axis?.['data']);
    const horizontal = isCategory(yAxes[0]) && !isCategory(xAxes[0]);
    const main = (horizontal ? yAxes : xAxes)[0];
    const names = (axis: Item | undefined) =>
      Array.isArray(axis?.['data']) ? axis['data'].map((name) => String(valueOf(name))) : [];
    const mainNames = names(main);
    const nameOf = (value: unknown, axis: Item | undefined, axisNames: string[]) => {
      if (typeof value === 'number' && axisNames.length > 0) return axisNames[value] ?? String(value);
      if (axis?.['type'] === 'time') return formatDate(value as string | number);
      return write(value) ?? '';
    };

    series.forEach(({ item, data }, column) => {
      const type = item['type'];
      data.forEach((raw, i) => {
        const value = valueOf(raw);
        if (type === 'heatmap' && Array.isArray(value)) {
          const label = `${nameOf(value[0], xAxes[0], names(xAxes[0]))}, ${nameOf(value[1], yAxes[0], names(yAxes[0]))}`;
          add(label, label, column, value[2], i);
        } else if (Array.isArray(value) && type !== 'candlestick' && type !== 'boxplot') {
          const [x, ...rest] = horizontal ? [value[1], value[0]] : value;
          const label = nameOf(x, main, mainNames);
          // Several points of a scatter can have the same x.
          const key = type === 'line' || type === 'bar' ? label : `${column}:${i}`;
          add(key, label, column, rest.length === 1 ? rest[0] : rest, i);
        } else {
          add(String(i), mainNames[i] ?? String(i + 1), column, value, i);
        }
      });
    });
  } else {
    return null;
  }

  return { corner: messages.category, columns, rows: [...rows.values()] };
}

function readRadar(
  source: Item,
  series: { item: Item; index: number; data: unknown[] }[],
  messages: NChartsMessages,
  write: (value: unknown) => string | null,
): NChartTable {
  const indicators = listOf(listOf(source['radar'])[0]?.['indicator']);
  const shapes = series.flatMap(({ item, index, data }) =>
    data.map((shape, dataIndex) => ({
      name: String((isObject(shape) && shape['name']) || item['name'] || messages.value),
      values: valueOf(shape),
      point: { seriesIndex: index, dataIndex },
    })),
  );
  return {
    corner: messages.category,
    columns: shapes.map(({ name }) => name),
    rows: indicators.map((indicator, i) => ({
      label: String(indicator['name'] ?? i + 1),
      values: shapes.map(({ values }) => write(Array.isArray(values) ? values[i] : null)),
      points: shapes.map(({ point }) => point),
    })),
  };
}

/** Shortens a long table to its first, last, lowest and highest values. */
export function summarizeChartTable(
  table: NChartTable,
  option: NChartOption,
  messages: NChartsMessages,
): NChartTable {
  if (table.rows.length <= MAX_ROWS) return table;
  const all = listOf((option as Item)['series']);
  const numberAt = (row: NChartTableRow, column: number): number | null => {
    const point = row.points[column];
    if (!point) return null;
    const value = valueOf((all[point.seriesIndex]['data'] as unknown[])[point.dataIndex]);
    const number = Array.isArray(value) ? value[1] : value;
    return typeof number === 'number' ? number : null;
  };
  const pick = (better: (a: number, b: number) => boolean) =>
    table.columns.map((_, column) => {
      let best: { row: NChartTableRow; value: number } | null = null;
      for (const row of table.rows) {
        const value = numberAt(row, column);
        if (value !== null && (!best || better(value, best.value))) best = { row, value };
      }
      return best && `${best.row.values[column]} (${best.row.label})`;
    });
  const edge = (rows: readonly NChartTableRow[]) =>
    table.columns.map((_, column) => {
      const row = rows.find((candidate) => candidate.values[column] !== null);
      return row ? `${row.values[column]} (${row.label})` : null;
    });
  const toRow = (label: string, values: (string | null)[]): NChartTableRow => ({
    label,
    values,
    points: values.map(() => null),
  });
  return {
    ...table,
    rows: [
      toRow(messages.first, edge(table.rows)),
      toRow(messages.last, edge([...table.rows].reverse())),
      toRow(messages.lowest, pick((a, b) => a < b)),
      toRow(messages.highest, pick((a, b) => a > b)),
    ],
  };
}
