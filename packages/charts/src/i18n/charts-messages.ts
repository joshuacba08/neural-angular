/** Texts of the chart components. */
export interface NChartsMessages {
  /** Name of a chart that has no title. */
  chart: string;
  loading: string;
  empty: string;
  error: string;
  retry: string;
  /** Says how to read the values with the keyboard. */
  chartHelp: string;
  /** Header of the column with the names, in the table for screen readers. */
  category: string;
  /** Header of the column with the values, if the series has no name. */
  value: string;
  noValue: string;
  /** Rows that summarize a long series. */
  first: string;
  last: string;
  lowest: string;
  highest: string;
  /** Name of a 3D chart that has no title. */
  chart3d: string;
  /** Says how to turn a 3D chart with the keyboard. */
  chart3dHelp: string;
  row: (index: number) => string;
  column: (index: number) => string;
  /** Name of the buttons that choose the period of the activity matrix. */
  periods: string;
  activity: string;
  /** Name of a cell of the activity matrix. */
  level: (level: number) => string;
  /** How many cells of the activity matrix are not empty. */
  activeCells: (active: number, total: number) => string;
  less: string;
  more: string;
}

/** Texts in English. They are the default. */
export const N_CHARTS_MESSAGES_EN: NChartsMessages = {
  chart: 'Chart',
  loading: 'Loading the chart…',
  empty: 'No data available',
  error: 'The chart could not be loaded.',
  retry: 'Retry',
  chartHelp: 'Use the arrow keys to read the values.',
  category: 'Category',
  value: 'Value',
  noValue: 'No value',
  first: 'First',
  last: 'Last',
  lowest: 'Lowest',
  highest: 'Highest',
  chart3d: '3D chart',
  chart3dHelp: 'Use the arrow keys to turn it, plus and minus to zoom, and 0 to go back to the start.',
  row: (index) => `Row ${index}`,
  column: (index) => `Column ${index}`,
  periods: 'Period',
  activity: 'Activity',
  level: (level) => `Level ${level} of 4`,
  activeCells: (active, total) => `${active} of ${total} with activity`,
  less: 'Less',
  more: 'More',
};
