import { DOCUMENT, Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal, type ComponentType } from '@angular/cdk/portal';

import { normalizePanelClass } from '../overlay/overlay-utils.js';
import { directionOf, physicalPosition } from '../overlay/direction.js';
import { NDrawerComponent } from './drawer.component.js';
import {
  drawerOverlayWidth,
  resolveDrawerPositionStrategy,
} from './drawer-position.js';
import { NDrawerRef } from './drawer-ref.js';
import { N_DRAWER_CONTAINER_DATA, N_DRAWER_DATA } from './drawer.tokens.js';
import type { NDrawerConfig, NDrawerContainerData } from './drawer.types.js';

/** Opens a component or template in a panel at an edge of the screen. */
@Injectable({ providedIn: 'root' })
export class NDrawerService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  open<TData = unknown, TResult = unknown>(
    componentOrTemplate: ComponentType<unknown> | TemplateRef<unknown>,
    config: NDrawerConfig<TData> = {},
  ): NDrawerRef<TResult> {
    const direction = directionOf(this.document.body);
    const drawerConfig = {
      title: config.header ?? config.title,
      header: config.header ?? config.title,
      ariaLabel: config.ariaLabel,
      description: config.description,
      data: config.data,
      position: physicalPosition(config.position ?? 'end', direction),
      size: config.size ?? 'md',
      modal: config.modal ?? true,
      closeOnBackdropClick:
        config.closeOnBackdropClick ?? config.dismissableMask ?? true,
      closeOnEscape: config.closeOnEscape ?? true,
      showCloseButton: config.showCloseButton ?? config.closable ?? true,
      panelClass: config.panelClass,
    };
    const overlayRef = this.overlay.create({
      direction,
      hasBackdrop: drawerConfig.modal,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-drawer-overlay-panel', drawerConfig.panelClass),
      width: drawerOverlayWidth(drawerConfig.position),
      positionStrategy: resolveDrawerPositionStrategy(this.overlay, drawerConfig.position),
      scrollStrategy: drawerConfig.modal
        ? this.overlay.scrollStrategies.block()
        : this.overlay.scrollStrategies.noop(),
      disposeOnNavigation: true,
    });
    const drawerRef = new NDrawerRef<TResult>(overlayRef);
    const data: NDrawerContainerData<TData> = {
      config: drawerConfig,
      content: componentOrTemplate,
    };
    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [
        { provide: NDrawerRef, useValue: drawerRef },
        { provide: N_DRAWER_CONTAINER_DATA, useValue: data },
        { provide: N_DRAWER_DATA, useValue: drawerConfig.data },
      ],
    });

    overlayRef.attach(new ComponentPortal(NDrawerComponent, null, portalInjector));

    if (drawerConfig.modal && drawerConfig.closeOnBackdropClick) {
      overlayRef.backdropClick().subscribe(() => drawerRef.close());
    }

    if (drawerConfig.closeOnEscape) {
      overlayRef.keydownEvents().subscribe((event) => {
        if (event.key === 'Escape') {
          drawerRef.close();
        }
      });
    }

    return drawerRef;
  }
}
