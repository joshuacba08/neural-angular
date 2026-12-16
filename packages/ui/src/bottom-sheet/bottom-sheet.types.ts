import type { TemplateRef } from '@angular/core';
import type { ComponentType } from '@angular/cdk/portal';

export interface NBottomSheetConfig<TData = unknown> {
  /** Title of the sheet. */
  header?: string;
  /** Text below the title. */
  description?: string;
  /** Accessible name of a sheet without `header`. */
  ariaLabel?: string;
  /** Value for the content, read with `N_BOTTOM_SHEET_DATA`. */
  data?: TData;
  /** Shows the close button. Default: `true`. */
  closable?: boolean;
  /** Closes the sheet when the backdrop is pressed. Default: `true`. */
  dismissableMask?: boolean;
  /** Closes the sheet with the Escape key. Default: `true`. */
  closeOnEscape?: boolean;
  /** Shows a handle and lets people drag the sheet down. Default: `true`. */
  dragToClose?: boolean;
  /** Extra CSS classes for the floating panel. */
  panelClass?: string | string[];
}

export type NBottomSheetContent = ComponentType<unknown> | TemplateRef<unknown>;
