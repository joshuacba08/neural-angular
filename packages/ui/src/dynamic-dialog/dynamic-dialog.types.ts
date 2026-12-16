import type {
  NDialogConfig,
  NDialogPosition,
  NDialogSize,
} from '../dialog/dialog.types.js';

export type NDynamicDialogSize = NDialogSize;
export type NDynamicDialogPosition = NDialogPosition;
export type NDynamicDialogConfig<TData = unknown> = NDialogConfig<TData>;
