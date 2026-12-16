export interface NTreeSelectNode<T = unknown> {
  key: string;
  label: string;
  data?: T;
  icon?: string;
  selectable?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  children?: NTreeSelectNode<T>[];
}

export type NTreeSelectMode = 'single' | 'multiple';
export type NTreeSelectDisplay = 'comma' | 'chip';
