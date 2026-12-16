export type NTooltipPosition = 'top' | 'bottom' | 'left' | 'right';
export type NTooltipEvent = 'both' | 'hover' | 'focus';

export interface NTooltipData {
  id?: string;
  text: string;
  position?: NTooltipPosition;
}
