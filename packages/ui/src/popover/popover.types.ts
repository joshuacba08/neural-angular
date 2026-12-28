import type { TemplateRef } from '@angular/core';

import type { NOverlayPosition } from '../overlay/overlay.types.js';

export type NPopoverPosition = NOverlayPosition;
export type NPopoverTrigger = 'click' | 'hover' | 'focus';

export type NPopoverContent = TemplateRef<unknown> | string;

export interface NPopoverData {
  content: NPopoverContent;
  /** ID of the panel. */
  id?: string;
  /** `dialog` takes focus; `tooltip` only describes its trigger. */
  role?: 'dialog' | 'tooltip';
}
