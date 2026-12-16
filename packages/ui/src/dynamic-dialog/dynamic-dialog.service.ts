import { Injectable, TemplateRef, inject } from '@angular/core';
import type { ComponentType } from '@angular/cdk/portal';

import { NDialogRef } from '../dialog/dialog-ref.js';
import { NDialogService } from '../dialog/dialog.service.js';
import type { NDynamicDialogConfig } from './dynamic-dialog.types.js';

/**
 * Programmatic service for opening Angular components or templates dynamically
 * inside a Neural modal dialog container with typed data and close results.
 */
@Injectable({ providedIn: 'root' })
export class NDynamicDialogService {
  private readonly dialogService = inject(NDialogService);

  open<TData = unknown, TResult = unknown>(
    componentOrTemplate: ComponentType<unknown> | TemplateRef<unknown>,
    config: NDynamicDialogConfig<TData> = {},
  ): NDialogRef<TResult> {
    return this.dialogService.open<TData, TResult>(componentOrTemplate, config);
  }
}
