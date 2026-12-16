import type { NIconName } from '../icon/icon.types.js';

export interface NMenuCommandEvent {
  originalEvent: Event;
  item: NMenuItem;
}

export interface NMenuItem {
  id?: string;
  label?: string;
  icon?: NIconName;
  badge?: string;
  shortcut?: string;
  url?: string;
  target?: string;
  disabled?: boolean;
  separator?: boolean;
  danger?: boolean;
  active?: boolean;
  items?: NMenuItem[];
  command?: (event: NMenuCommandEvent) => void;
}
