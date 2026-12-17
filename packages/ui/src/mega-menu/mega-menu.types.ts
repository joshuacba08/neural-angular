import type { NIconName } from '../icon/icon.types.js';
import type { NMenuItem } from '../menu/menu.types.js';

export type NMegaMenuOrientation = 'horizontal' | 'vertical';

export interface NMegaMenuColumn {
  label?: string;
  items: NMenuItem[];
}

export interface NMegaMenuItem {
  label: string;
  icon?: NIconName;
  badge?: string;
  disabled?: boolean;
  /** Address to open. Entries with `columns` ignore it. */
  url?: string;
  /** Where to open the `url`, such as `_blank`. */
  target?: string;
  /** Columns of grouped links displayed in the mega dropdown panel. */
  columns?: NMegaMenuColumn[];
  command?: (event: { originalEvent: Event; item: NMegaMenuItem }) => void;
}
