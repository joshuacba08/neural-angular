export type NToastVariant =
  | 'neutral'
  | 'success'
  | 'info'
  | 'warning'
  | 'warn'
  | 'danger'
  | 'error'
  | 'secondary'
  | 'contrast';

/**
 * `left` and `right` are sides of the screen. `start` and `end` follow the text:
 * `start` is the left where the text reads from left to right.
 */
export type NToastPosition =
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'top-right'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'bottom-center'
  | 'center';

export interface NToastConfig {
  title?: string;
  /** PrimeNG-compatible alias for `title`. */
  summary?: string;
  icon?: string;
  variant?: NToastVariant;
  /** PrimeNG-compatible alias for `variant`. */
  severity?: NToastVariant;
  duration?: number;
  /** PrimeNG-compatible alias for `duration`. */
  life?: number;
  sticky?: boolean;
  position?: NToastPosition;
  dismissible?: boolean;
  /** PrimeNG-compatible alias for `dismissible`. */
  closable?: boolean;
}

export interface NToastData {
  title: string;
  icon: string;
  variant: NToastVariant;
  duration: number;
  position: NToastPosition;
  dismissible: boolean;
  message: string;
}
