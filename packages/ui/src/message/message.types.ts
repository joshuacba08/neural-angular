import type { NIconName } from '../icon/icon.types.js';

export type NMessageSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'warning'
  | 'error'
  | 'danger'
  | 'secondary'
  | 'contrast';

export type NMessageVariant = 'filled' | 'outlined' | 'simple';

export type NMessageSize = 'small' | 'normal' | 'large' | 'sm' | 'md' | 'lg';

export interface NToastMessage {
  id?: string | number;
  key?: string;
  severity?: NMessageSeverity;
  summary?: string;
  detail?: string;
  icon?: NIconName;
  life?: number;
  sticky?: boolean;
  closable?: boolean;
  data?: unknown;
}
