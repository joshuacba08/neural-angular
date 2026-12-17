import { Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { Overlay, type GlobalPositionStrategy } from '@angular/cdk/overlay';
import { ComponentPortal, type ComponentType } from '@angular/cdk/portal';

import { normalizePanelClass } from '../overlay/overlay-utils.js';
import { safeAreaGap } from '../overlay/safe-area.js';
import { N_DIALOG_CONTAINER_DATA, N_DIALOG_DATA } from './dialog.tokens.js';
import { NDialogComponent } from './dialog.component.js';
import { NDialogRef } from './dialog-ref.js';
import type {
  NDialogConfig,
  NDialogContainerData,
  NDialogPosition,
} from './dialog.types.js';

/** Returns the CDK position strategy of a dialog. */
export function resolveDialogPositionStrategy(
  overlay: Overlay,
  position: NDialogPosition,
): GlobalPositionStrategy {
  const strategy = overlay.position().global();

  switch (position) {
    case 'top':
      return strategy.top(safeAreaGap('top', 24)).centerHorizontally();
    case 'bottom':
      return strategy.bottom(safeAreaGap('bottom', 24)).centerHorizontally();
    case 'left':
      return strategy.left(safeAreaGap('left', 24)).centerVertically();
    case 'right':
      return strategy.right(safeAreaGap('right', 24)).centerVertically();
    case 'topleft':
      return strategy.top(safeAreaGap('top', 24)).left(safeAreaGap('left', 24));
    case 'topright':
      return strategy.top(safeAreaGap('top', 24)).right(safeAreaGap('right', 24));
    case 'bottomleft':
      return strategy.bottom(safeAreaGap('bottom', 24)).left(safeAreaGap('left', 24));
    case 'bottomright':
      return strategy.bottom(safeAreaGap('bottom', 24)).right(safeAreaGap('right', 24));
    default:
      return strategy.centerHorizontally().centerVertically();
  }
}

/** Opens a component or template as a modal dialog. */
@Injectable({ providedIn: 'root' })
export class NDialogService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);

  open<TData = unknown, TResult = unknown>(
    componentOrTemplate: ComponentType<unknown> | TemplateRef<unknown>,
    config: NDialogConfig<TData> = {},
  ): NDialogRef<TResult> {
    const dialogConfig = {
      title: config.header ?? config.title,
      header: config.header ?? config.title,
      description: config.description,
      data: config.data,
      size: config.size ?? 'md',
      position: config.position ?? 'center',
      modal: config.modal ?? true,
      maximizable: config.maximizable ?? false,
      closeOnBackdropClick:
        config.closeOnBackdropClick ?? config.dismissableMask ?? true,
      closeOnEscape: config.closeOnEscape ?? true,
      showCloseButton: config.showCloseButton ?? config.closable ?? true,
      panelClass: config.panelClass,
    };

    const overlayRef = this.overlay.create({
      hasBackdrop: dialogConfig.modal,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-dialog-overlay-panel', dialogConfig.panelClass),
      positionStrategy: resolveDialogPositionStrategy(this.overlay, dialogConfig.position),
      scrollStrategy: dialogConfig.modal
        ? this.overlay.scrollStrategies.block()
        : this.overlay.scrollStrategies.noop(),
      disposeOnNavigation: true,
    });
    const dialogRef = new NDialogRef<TResult>(overlayRef);
    const data: NDialogContainerData<TData> = {
      config: dialogConfig,
      content: componentOrTemplate,
    };
    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [
        { provide: NDialogRef, useValue: dialogRef },
        { provide: N_DIALOG_CONTAINER_DATA, useValue: data },
        { provide: N_DIALOG_DATA, useValue: dialogConfig.data },
      ],
    });

    overlayRef.attach(new ComponentPortal(NDialogComponent, null, portalInjector));

    if (dialogConfig.modal && dialogConfig.closeOnBackdropClick) {
      overlayRef.backdropClick().subscribe(() => dialogRef.close());
    }

    if (dialogConfig.closeOnEscape) {
      overlayRef.keydownEvents().subscribe((event) => {
        if (event.key === 'Escape') {
          dialogRef.close();
        }
      });
    }

    return dialogRef;
  }
}
