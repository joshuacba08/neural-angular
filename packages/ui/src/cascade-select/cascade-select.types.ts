export interface NCascadeOption<T = unknown> {
  label: string;
  value?: T;
  icon?: string;
  disabled?: boolean;
  children?: NCascadeOption<T>[];
}

export interface NCascadeSelectChange<T = unknown> {
  value: T;
  option: NCascadeOption<T>;
  path: NCascadeOption<T>[];
}
