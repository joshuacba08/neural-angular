import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  DOCUMENT,
  Injectable,
  Injector,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import {
  type GlobalPositionStrategy,
  Overlay,
  type OverlayRef,
  ViewportRuler,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { safeAreaGap } from '../overlay/safe-area.js';
import { directionOf, physicalPosition } from '../overlay/direction.js';
import { NToastComponent } from './toast.component.js';
import { NToastRef } from './toast-ref.js';
import { N_TOAST_DATA } from './toast.tokens.js';
import type {
  NToastConfig,
  NToastData,
  NToastPosition,
  NToastVariant,
} from './toast.types.js';

/** Distance to the edge of the screen and between toasts, in pixels. */
const EDGE = 16;
const GAP = 12;

interface OpenToast {
  ref: NToastRef;
  overlayRef: OverlayRef;
  strategy: GlobalPositionStrategy;
  position: NToastPosition;
}

/** Shows brief notifications over the page. */
@Injectable({ providedIn: 'root' })
export class NToastService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly viewport = inject(ViewportRuler);
  private readonly toasts: OpenToast[] = [];
  private resizes = Subscription.EMPTY;

  show(message: string, config: NToastConfig = {}): NToastRef {
    const variant = config.severity ?? config.variant ?? 'neutral';
    const duration = config.sticky ? 0 : (config.life ?? config.duration ?? 4000);
    const direction = directionOf(this.document.body);
    const data: NToastData = {
      title: config.summary ?? config.title ?? '',
      icon: config.icon ?? this.defaultIcon(variant),
      variant,
      duration,
      position: physicalPosition(config.position ?? 'bottom-end', direction),
      dismissible: config.closable ?? config.dismissible ?? true,
      message,
    };

    const strategy = this.toastPosition(data.position);
    const overlayRef = this.overlay.create({
      direction,
      hasBackdrop: false,
      panelClass: ['n-toast-overlay-panel', `n-toast-pos--${data.position}`],
      positionStrategy: strategy,
      scrollStrategy: this.overlay.scrollStrategies.noop(),
    });
    const toastRef = new NToastRef(overlayRef);

    if (!isPlatformBrowser(this.platformId)) {
      overlayRef.dispose();
      return toastRef;
    }

    const portalInjector = Injector.create({
      parent: this.injector,
      providers: [
        { provide: NToastRef, useValue: toastRef },
        { provide: N_TOAST_DATA, useValue: data },
      ],
    });

    const toast = {
      ref: toastRef,
      overlayRef,
      strategy,
      position: data.position,
    };
    if (this.toasts.length === 0) {
      this.resizes = this.viewport.change().subscribe(() => this.stackAll());
    }
    this.toasts.push(toast);
    overlayRef.detachments().subscribe(() => this.removeToast(toast));
    overlayRef.attach(new ComponentPortal(NToastComponent, null, portalInjector));
    // The height is known after the toast is in the page.
    afterNextRender(() => this.stack(toast.position), {
      injector: this.injector,
    });
    toastRef.startAutoDismiss(data.duration);

    return toastRef;
  }

  success(message: string, config: NToastConfig = {}): NToastRef {
    return this.show(message, { ...config, variant: 'success' });
  }

  info(message: string, config: NToastConfig = {}): NToastRef {
    return this.show(message, { ...config, variant: 'info' });
  }

  warning(message: string, config: NToastConfig = {}): NToastRef {
    return this.show(message, { ...config, variant: 'warning' });
  }

  warn(message: string, config: NToastConfig = {}): NToastRef {
    return this.warning(message, config);
  }

  danger(message: string, config: NToastConfig = {}): NToastRef {
    return this.show(message, { ...config, variant: 'danger' });
  }

  error(message: string, config: NToastConfig = {}): NToastRef {
    return this.danger(message, config);
  }

  dismissAll(): void {
    [...this.toasts].forEach((toast) => toast.ref.dismiss());
  }

  /** Places the toasts of a position one after the other, without overlaps. */
  private stack(position: NToastPosition): void {
    const toasts = this.toasts.filter((toast) => toast.position === position);
    const heights = toasts.map(
      ({ overlayRef }) => overlayRef.overlayElement.offsetHeight,
    );
    const total = heights.reduce((sum, height) => sum + height + GAP, -GAP);
    let start = 0;

    toasts.forEach(({ strategy, overlayRef }, index) => {
      if (position === 'center') {
        // The offset is a margin, which moves a centered toast by its half.
        const shift = 2 * start + heights[index] - total;
        strategy.centerVertically(`${shift}px`);
      } else if (position.startsWith('top')) {
        strategy.top(safeAreaGap('top', EDGE + start));
      } else {
        strategy.bottom(safeAreaGap('bottom', EDGE + start));
      }
      overlayRef.updatePosition();
      start += heights[index] + GAP;
    });
  }

  private stackAll(): void {
    new Set(this.toasts.map(({ position }) => position)).forEach((position) =>
      this.stack(position),
    );
  }

  private toastPosition(position: NToastPosition): GlobalPositionStrategy {
    const strategy = this.overlay.position().global();

    if (position === 'center') {
      return strategy.centerHorizontally().centerVertically();
    }

    if (position.startsWith('top')) {
      strategy.top(safeAreaGap('top', EDGE));
    } else {
      strategy.bottom(safeAreaGap('bottom', EDGE));
    }

    if (position.endsWith('left')) {
      return strategy.left(safeAreaGap('left', EDGE));
    }

    if (position.endsWith('center')) {
      return strategy.centerHorizontally();
    }

    return strategy.right(safeAreaGap('right', EDGE));
  }

  private defaultIcon(variant: NToastVariant): string {
    if (variant === 'success') {
      return 'circle-check';
    }

    if (variant === 'danger' || variant === 'error') {
      return 'circle-x';
    }

    if (variant === 'warning' || variant === 'warn') {
      return 'alert-circle';
    }

    return 'info';
  }

  private removeToast(toast: OpenToast): void {
    const index = this.toasts.indexOf(toast);
    if (index < 0) return;

    this.toasts.splice(index, 1);
    if (this.toasts.length === 0) this.resizes.unsubscribe();
    for (const { overlayRef, position } of this.toasts) {
      if (position === toast.position) {
        overlayRef.addPanelClass('n-toast-moving');
      }
    }
    this.stack(toast.position);
  }
}
