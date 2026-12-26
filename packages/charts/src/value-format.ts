import type { NChartValueFormat } from './types.js';

/** Makes the function that writes the values of a chart in a language. */
export function createChartValueFormatter(
  locale: string,
  format?: NChartValueFormat,
): (value: number) => string {
  if (typeof format === 'function') return format;
  const intl = new Intl.NumberFormat(locale, format ?? { maximumFractionDigits: 10 });
  return (value) => intl.format(value);
}

/** Names of the months and days for the time axes. English is the one of ECharts. */
export function createEChartsLocale(locale: string): object | undefined {
  if (/^en\b/i.test(locale)) return undefined;
  const names = (count: number, options: Intl.DateTimeFormatOptions, date: (i: number) => number) => {
    const intl = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return Array.from({ length: count }, (_, i) => intl.format(date(i)));
  };
  const month = (i: number) => Date.UTC(2023, i, 15);
  // The first of January of 2023 was a Sunday.
  const day = (i: number) => Date.UTC(2023, 0, 1 + i);
  return {
    time: {
      month: names(12, { month: 'long' }, month),
      monthAbbr: names(12, { month: 'short' }, month),
      dayOfWeek: names(7, { weekday: 'long' }, day),
      dayOfWeekAbbr: names(7, { weekday: 'short' }, day),
    },
  };
}
