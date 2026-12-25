import type { ElementRef } from '@angular/core';

import type { NButtonVariant } from '../button/button.types.js';
import type { NIconName } from '../icon/icon.types.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';

export type NConfirmationSeverity = 'info' | 'warning' | 'danger' | 'success';

export type NConfirmDialogPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright';

export type NConfirmationRejectReason = 'reject' | 'dismiss';

export type NConfirmationFocus = 'accept' | 'reject' | 'none';

export interface NConfirmation {
  key?: string;
  target?: EventTarget | ElementRef<HTMLElement> | HTMLElement | null;
  header?: string;
  message?: string;
  icon?: NIconName;
  severity?: NConfirmationSeverity;
  acceptLabel?: string;
  rejectLabel?: string;
  acceptVisible?: boolean;
  rejectVisible?: boolean;
  acceptButtonVariant?: NButtonVariant;
  rejectButtonVariant?: NButtonVariant;
  /** Button that has the focus at the start. Default: `reject`. */
  defaultFocus?: NConfirmationFocus;
  dismissableMask?: boolean;
  closeOnEscape?: boolean;
  position?: NConfirmDialogPosition;
  popupPosition?: NOverlayPosition;
  accept?: () => void;
  reject?: (reason?: NConfirmationRejectReason) => void;
}
