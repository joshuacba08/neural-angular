import type { ConnectedPosition } from '@angular/cdk/overlay';

/** Opens the panel of a field below it, or above it when it does not fit. */
export const FIELD_PANEL_POSITIONS: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top',
    offsetY: 8,
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom',
    offsetY: -8,
  },
];
