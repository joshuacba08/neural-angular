import type { ConnectedPosition } from '@angular/cdk/overlay';

/**
 * `left` and `right` are sides of the screen. `start` and `end` follow the text:
 * `start` is the left where the text reads from left to right.
 */
export type NOverlayPosition =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'start'
  | 'end';

export type NOverlayPanelClass = string | string[] | undefined;

export interface NOverlayContentContext<TData = unknown, TRef = unknown> {
  $implicit: TData | undefined;
  data: TData | undefined;
  ref: TRef;
}

export type NOverlayConnectedPosition = ConnectedPosition;
