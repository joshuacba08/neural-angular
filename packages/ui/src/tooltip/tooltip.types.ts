import type { NOverlayPosition } from '../overlay/overlay.types.js';

export type NTooltipPosition = NOverlayPosition;
export type NTooltipEvent = 'both' | 'hover' | 'focus';

export interface NTooltipData {
  id?: string;
  text: string;
  position?: NTooltipPosition;
}
