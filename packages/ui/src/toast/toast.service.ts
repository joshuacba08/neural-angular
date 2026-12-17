import { isPlatformBrowser } from '@angular/common';
import { Injectable, Injector, PLATFORM_ID, inject } from '@angular/core';
import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';

import { safeAreaGap } from '../overlay/safe-area.js';
import { NToastComponent } from './toast.component.js';
import { NToastRef } from './toast-ref.js';
import { N_TOAST_DATA } from './toast.tokens.js';
import type {
  NToastConfig,
  NToastData,
  NToastPosition,
  NToastVariant,
} from './toast.types.js';

/** Shows brief notifications over the page. */
@Injectable({ providedIn: 'root' })
export class NToastService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly toasts: NToastRef[] = [];

  show(message: string, config: NToastConfig = {}): NToastRef {
    const variant = config.severity ?? config.variant ?? 'neutral';
    const duration = config.sticky ? 0 : (config.life ?? config.duration ?? 4000);
    const data: NToastData = {
      title: config.summary ?? config.title ?? '',
      icon: config.icon ?? this.defaultIcon(variant),
      variant,
      duration,
      position: config.position ?? 'bottom-right',
      dismissible: config.closable ?? config.dismissible ?? true,
      message,
    };

    const overlayRef = this.overlay.create({
      hasBackdrop: false,
      panelClass: ['n-toast-overlay-panel', `n-toast-pos--${data.position}`],
      positionStrategy: this.toastPosition(data.position, this.toasts.length),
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

    this.toasts.push(toastRef);
    overlayRef.detachments().subscribe(() => this.removeToast(toastRef));
    overlayRef.attach(new ComponentPortal(NToastComponent, null, portalInjector));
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
    [...this.toasts].forEach((toast) => toast.dismiss());
  }

  private toastPosition(position: NToastPosition, index: number) {
    const offset = 16 + index * 92;
    const strategy = this.overlay.position().global();

    if (position === 'center') {
      return strategy.centerHorizontally().centerVertically();
    }

    if (position.startsWith('top')) {
      strategy.top(safeAreaGap('top', offset));
    } else {
      strategy.bottom(safeAreaGap('bottom', offset));
    }

    if (position.endsWith('left')) {
      return strategy.left(safeAreaGap('left', 16));
    }

    if (position.endsWith('center')) {
      return strategy.centerHorizontally();
    }

    return strategy.right(safeAreaGap('right', 16));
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

  private removeToast(toastRef: NToastRef): void {
    const index = this.toasts.indexOf(toastRef);

    if (index >= 0) {
      this.toasts.splice(index, 1);
    }
  }
}
