import { DOCUMENT, ElementRef, Injector } from '@angular/core';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';

import { normalizePanelClass } from '../overlay/overlay-utils.js';
import { directionOf } from '../overlay/direction.js';
import {
  N_BOTTOM_SHEET_CONTAINER_DATA,
  NBottomSheetContainer,
  type NBottomSheetContainerData,
} from './bottom-sheet-container.component.js';
import { NBottomSheetRef } from './bottom-sheet-ref.js';
import { N_BOTTOM_SHEET_DATA } from './bottom-sheet.tokens.js';

/** Opens the overlay for both `n-bottom-sheet` and `NBottomSheetService`. */
export function openBottomSheet<TResult>(
  parent: Injector,
  data: NBottomSheetContainerData,
): { ref: NBottomSheetRef<TResult>; overlayRef: OverlayRef } {
  const { config } = data;
  const overlay = parent.get(Overlay);
  // The sheet reads like the component that opens it, or like the page.
  const opener =
    parent.get<ElementRef<Element> | null>(ElementRef, null)?.nativeElement ??
    parent.get(DOCUMENT).body;
  const overlayRef = overlay.create({
    direction: directionOf(opener),
    hasBackdrop: true,
    backdropClass: 'n-overlay-backdrop',
    panelClass: normalizePanelClass(
      'n-bottom-sheet-overlay-panel',
      config().panelClass,
    ),
    width: '100%',
    maxWidth: 'var(--n-bottom-sheet-max-width)',
    positionStrategy: overlay
      .position()
      .global()
      .bottom('0')
      .centerHorizontally(),
    scrollStrategy: overlay.scrollStrategies.block(),
    disposeOnNavigation: true,
  });
  const ref = new NBottomSheetRef<TResult>(overlayRef);

  overlayRef.attach(
    new ComponentPortal(
      NBottomSheetContainer,
      null,
      Injector.create({
        parent,
        providers: [
          { provide: NBottomSheetRef, useValue: ref },
          { provide: N_BOTTOM_SHEET_CONTAINER_DATA, useValue: data },
          { provide: N_BOTTOM_SHEET_DATA, useValue: config().data },
        ],
      }),
    ),
  );
  overlayRef.backdropClick().subscribe(() => {
    if (config().dismissableMask ?? true) ref.close();
  });
  overlayRef.keydownEvents().subscribe((event) => {
    if (event.key === 'Escape' && (config().closeOnEscape ?? true)) ref.close();
  });

  return { ref, overlayRef };
}
