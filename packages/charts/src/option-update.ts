import type { EChartsType } from 'echarts/core';

import type { NChartOption } from './types.js';

type Item = Record<string, unknown>;

const isObject = (value: unknown): value is Item =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Describes which keys an option has, without its values. ECharts can merge an
 * option in the one before it only if both have the same keys.
 */
export function describeOptionShape(value: unknown, key = ''): string {
  if (value === undefined) return '-';
  if (Array.isArray(value)) {
    return key === 'data' ? '[]' : `[${value.map((item) => describeOptionShape(item)).join()}]`;
  }
  if (!isObject(value) || Object.getPrototypeOf(value) !== Object.prototype) return '';
  return `{${Object.keys(value)
    .map((name) =>
      name === 'type' || name === 'id'
        ? `${name}=${String(value[name])}`
        : `${name}:${describeOptionShape(value[name], name)}`,
    )
    .join()}}`;
}

/** Puts in an option the series that people hid and the range that they chose. */
export function keepChartState(instance: EChartsType, option: NChartOption): NChartOption {
  const current = instance.getOption() as Item | undefined;
  if (!current) return option;
  const result: Item = { ...option };
  const each = (key: string, change: (next: Item, previous: Item) => Item) => {
    const previous = current[key];
    const next = result[key];
    if (!Array.isArray(previous) || !next) return;
    const items = (Array.isArray(next) ? next : [next]).map((item, i) =>
      isObject(item) && isObject(previous[i]) ? change(item, previous[i]) : item,
    );
    result[key] = Array.isArray(next) ? items : items[0];
  };
  each('legend', (next, previous) =>
    next['selected'] || !previous['selected'] ? next : { ...next, selected: previous['selected'] },
  );
  each('dataZoom', (next, previous) =>
    ['start', 'end', 'startValue', 'endValue'].some((name) => next[name] !== undefined)
      ? next
      : { ...next, start: previous['start'], end: previous['end'] },
  );
  return result;
}
