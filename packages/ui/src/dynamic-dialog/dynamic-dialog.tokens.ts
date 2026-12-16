import { N_DIALOG_DATA } from '../dialog/dialog.tokens.js';

/**
 * Injection token providing data passed into a dynamically created dialog component.
 * Aliased to `N_DIALOG_DATA` so dynamic components work interchangeably with
 * `NDynamicDialogService` and `NDialogService`.
 */
export const N_DYNAMIC_DIALOG_DATA = N_DIALOG_DATA;
