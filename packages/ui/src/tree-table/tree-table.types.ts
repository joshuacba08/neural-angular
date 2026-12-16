export interface NTreeTableColumn {
  field: string;
  header: string;
  width?: string;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
}

export interface NTreeTableNode<T = Record<string, any>> {
  key: string;
  data: T;
  icon?: string;
  expanded?: boolean;
  selectable?: boolean;
  children?: NTreeTableNode<T>[];
}
