export interface NSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
  /** Heading to show the option under. */
  group?: string;
}

export type NSelectSize = 'sm' | 'md' | 'lg';
