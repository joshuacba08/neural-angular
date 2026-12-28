import { DOCUMENT, Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal, type ComponentType } from '@angular/cdk/portal';

import { normalizePanelClass } from '../overlay/overlay-utils.js';
import { directionOf } from '../overlay/direction.js';
import { N_DIALOG_CONTAINER_DATA, N_DIALOG_DATA } from './dialog.tokens.js';
import { NDialogComponent } from './dialog.component.js';
import { resolveDialogPositionStrategy } from './dialog-position.js';
import { NDialogRef } from './dialog-ref.js';
import type { NDialogConfig, NDialogContainerData } from './dialog.types.js';

/** Opens a component or template as a modal dialog. */
@Injectable({ providedIn: 'root' })
export class NDialogService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  open<TData = unknown, TResult = unknown>(
    componentOrTemplate: ComponentType<unknown> | TemplateRef<unknown>,
    config: NDialogConfig<TData> = {},
  ): NDialogRef<TResult> {
    const dialogConfig = {
      title: config.header ?? config.title,
      header: config.header ?? config.title,
      ariaLabel: config.ariaLabel,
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

    const direction = directionOf(this.document.body);
    const overlayRef = this.overlay.create({
      direction,
      hasBackdrop: dialogConfig.modal,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-dialog-overlay-panel', dialogConfig.panelClass),
      positionStrategy: resolveDialogPositionStrategy(
        this.overlay,
        dialogConfig.position,
        direction,
      ),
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
