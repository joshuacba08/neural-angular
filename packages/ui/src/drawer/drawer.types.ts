import type { TemplateRef } from '@angular/core';
import type { ComponentType } from '@angular/cdk/portal';

export type NDrawerPosition = 'left' | 'right' | 'top' | 'bottom' | 'full';
export type NDrawerSize = 'sm' | 'md' | 'lg' | 'xl';

export interface NDrawerConfig<TData = unknown> {
  /** Drawer heading (alias for `header`). */
  title?: string;
  /** Drawer heading (PrimeNG-compatible alias for `title`). */
  header?: string;
  /** Accessible name of a drawer without `header`. */
  ariaLabel?: string;
  description?: string;
  data?: TData;
  position?: NDrawerPosition;
  size?: NDrawerSize;
  modal?: boolean;
  closeOnBackdropClick?: boolean;
  /** PrimeNG-compatible alias for `closeOnBackdropClick`. */
  dismissableMask?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  /** PrimeNG-compatible alias for `showCloseButton`. */
  closable?: boolean;
  panelClass?: string | string[];
}

export type NDrawerContent = ComponentType<unknown> | TemplateRef<unknown>;

export type NResolvedDrawerConfig<TData = unknown> = Omit<
  NDrawerConfig<TData>,
  | 'position'
  | 'size'
  | 'modal'
  | 'closeOnBackdropClick'
  | 'closeOnEscape'
  | 'showCloseButton'
> & {
  position: NDrawerPosition;
  size: NDrawerSize;
  modal: boolean;
  closeOnBackdropClick: boolean;
  closeOnEscape: boolean;
  showCloseButton: boolean;
};

export interface NDrawerContainerData<TData = unknown> {
  config: NResolvedDrawerConfig<TData>;
  content: NDrawerContent;
}
