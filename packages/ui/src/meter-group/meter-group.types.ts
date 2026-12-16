import type { NIconName } from '../icon/icon.types.js';

export type NMeterGroupOrientation = 'horizontal' | 'vertical';
export type NMeterGroupLabelPosition = 'start' | 'end';

export interface NMeterItem {
  label: string;
  value: number;
  color?: string;
  icon?: NIconName;
}
