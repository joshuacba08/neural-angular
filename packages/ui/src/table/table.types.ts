export type NTableDensity = 'comfortable' | 'compact';
export type NTableVariant = 'default' | 'bordered' | 'surface';

export interface NTableSortEvent {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * A table column. Pass the row type, `NTableColumn<User>`, to type `format`
 * and to get suggestions for `key`. Keys outside the row type are allowed for
 * columns that only render a template, such as row actions.
 */
export interface NTableColumn<T = any> {
  key: Extract<keyof T, string> | (string & {});
  label: string;
  align?: 'start' | 'center' | 'end';
  width?: string;
  format?: (value: unknown, row: T) => string;
  sortable?: boolean;
}
