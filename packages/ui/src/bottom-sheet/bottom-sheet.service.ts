import { inject, Injectable, Injector, signal } from '@angular/core';

import { openBottomSheet } from './bottom-sheet-overlay.js';
import type { NBottomSheetRef } from './bottom-sheet-ref.js';
import type {
  NBottomSheetConfig,
  NBottomSheetContent,
} from './bottom-sheet.types.js';

/** Opens bottom sheets from code. */
@Injectable({ providedIn: 'root' })
export class NBottomSheetService {
  private readonly injector = inject(Injector);

  open<TData = unknown, TResult = unknown>(
    componentOrTemplate: NBottomSheetContent,
    config: NBottomSheetConfig<TData> = {},
  ): NBottomSheetRef<TResult> {
    return openBottomSheet<TResult>(this.injector, {
      content: componentOrTemplate,
      config: signal(config),
    }).ref;
  }
}
