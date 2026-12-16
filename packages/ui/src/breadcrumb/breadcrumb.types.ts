export interface NBreadcrumbItem {
  label?: string;
  icon?: string;
  /** Accessible name for an item that only shows an icon. */
  ariaLabel?: string;
  url?: string;
  disabled?: boolean;
}
