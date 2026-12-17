import type { NIconName } from '../icon/icon.types.js';

/** What the `command` of a menu item receives. */
export interface NMenuCommandEvent {
  originalEvent: Event;
  item: NMenuItem;
}

/** Entry of a menu. All the menus support the same properties. */
export interface NMenuItem {
  id?: string;
  label?: string;
  icon?: NIconName;
  badge?: string;
  /** Keys to show next to the label. The menu does not listen to them. */
  shortcut?: string;
  /** Address to open. Entries with `items` ignore it. */
  url?: string;
  /** Where to open the `url`, such as `_blank`. */
  target?: string;
  disabled?: boolean;
  /** Shows a line instead of an entry. */
  separator?: boolean;
  /** Highlights an action that destroys something. */
  danger?: boolean;
  /** Highlights the current entry. */
  active?: boolean;
  /**
   * Entries of the submenu. `NTieredMenu` shows any number of levels, and the
   * other menus show one. `NDock` has no submenus.
   */
  items?: NMenuItem[];
  /** Runs when the user activates the entry. */
  command?: (event: NMenuCommandEvent) => void;
}
