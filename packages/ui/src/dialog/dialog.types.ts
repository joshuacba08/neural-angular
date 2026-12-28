import type { TemplateRef } from '@angular/core';
import type { ComponentType } from '@angular/cdk/portal';

export type NDialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';

/**
 * `left` and `right` are sides of the screen. `start` and `end` follow the text:
 * `start` is the left where the text reads from left to right.
 */
export type NDialogPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright'
  | 'start'
  | 'end'
  | 'topstart'
  | 'topend'
  | 'bottomstart'
  | 'bottomend';

export interface NDialogConfig<TData = unknown> {
  /** Dialog heading (alias for `header`). */
  title?: string;
  /** Dialog heading (PrimeNG-compatible alias for `title`). */
  header?: string;
  /** Accessible name of a dialog without `header`. */
  ariaLabel?: string;
  description?: string;
  data?: TData;
  size?: NDialogSize;
  position?: NDialogPosition;
  modal?: boolean;
  maximizable?: boolean;
  closeOnBackdropClick?: boolean;
  /** PrimeNG-compatible alias for `closeOnBackdropClick`. */
  dismissableMask?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  /** PrimeNG-compatible alias for `showCloseButton`. */
  closable?: boolean;
  panelClass?: string | string[];
}

export type NDialogContent = ComponentType<unknown> | TemplateRef<unknown>;

export type NResolvedDialogConfig<TData = unknown> = Omit<
  NDialogConfig<TData>,
  | 'size'
  | 'position'
  | 'modal'
  | 'maximizable'
  | 'closeOnBackdropClick'
  | 'closeOnEscape'
  | 'showCloseButton'
> & {
  size: NDialogSize;
  position: NDialogPosition;
  modal: boolean;
  maximizable: boolean;
  closeOnBackdropClick: boolean;
  closeOnEscape: boolean;
  showCloseButton: boolean;
};

export interface NDialogContainerData<TData = unknown> {
  config: NResolvedDialogConfig<TData>;
  content: NDialogContent;
}
