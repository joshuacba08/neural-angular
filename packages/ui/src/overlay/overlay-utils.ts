import { importProvidersFrom, type EnvironmentProviders } from '@angular/core';
import { OverlayModule, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { Subscription, timer } from 'rxjs';

import type { NOverlayPanelClass, NOverlayPosition } from './overlay.types.js';

export const N_OVERLAY_EXIT_FAST_MS = 145;
export const N_OVERLAY_EXIT_BASE_MS = 185;
export const N_OVERLAY_EXIT_DRAWER_MS = 215;

/** Provides the Angular CDK overlays. */
export function provideNeuralOverlay(): EnvironmentProviders {
  return importProvidersFrom(OverlayModule);
}

/** Joins the base class of an overlay panel with the custom ones. */
export function normalizePanelClass(
  baseClass: string,
  panelClass?: NOverlayPanelClass,
): string[] {
  return [baseClass, ...(Array.isArray(panelClass) ? panelClass : panelClass ? [panelClass] : [])];
}

/**
 * Triggers the `.n-overlay-leaving` CSS exit animation on both the overlay panel
 * and backdrop before disposing the CDK `OverlayRef`.
 * SSR-safe: uses optional DOM checks and RxJS `timer` without raw browser globals.
 */
export function disposeOverlayWithAnimation(
  overlayRef: OverlayRef | undefined,
  exitDurationMs = N_OVERLAY_EXIT_BASE_MS,
  onDisposed?: () => void,
): Subscription {
  if (!overlayRef) {
    onDisposed?.();
    return Subscription.EMPTY;
  }

  if (!overlayRef.hasAttached() || exitDurationMs <= 0) {
    overlayRef.dispose();
    onDisposed?.();
    return Subscription.EMPTY;
  }

  overlayRef.addPanelClass('n-overlay-leaving');
  overlayRef.backdropElement?.classList?.add('n-overlay-leaving');

  return timer(exitDurationMs).subscribe(() => {
    overlayRef.dispose();
    onDisposed?.();
  });
}

/** Returns the CDK positions of an overlay, with fallbacks for when it does not fit. */
export function connectedPositions(position: NOverlayPosition): ConnectedPosition[] {
  const positions: Record<NOverlayPosition, ConnectedPosition[]> = {
    top: [
      {
        originX: 'center',
        originY: 'top',
        overlayX: 'center',
        overlayY: 'bottom',
        offsetY: -8,
      },
    ],
    bottom: [
      {
        originX: 'center',
        originY: 'bottom',
        overlayX: 'center',
        overlayY: 'top',
        offsetY: 8,
      },
    ],
    left: [
      {
        originX: 'start',
        originY: 'center',
        overlayX: 'end',
        overlayY: 'center',
        offsetX: -8,
      },
    ],
    right: [
      {
        originX: 'end',
        originY: 'center',
        overlayX: 'start',
        overlayY: 'center',
        offsetX: 8,
      },
    ],
  };

  const opposite: Record<NOverlayPosition, NOverlayPosition> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left',
  };

  return [
    ...positions[position],
    ...positions[opposite[position]],
    ...positions.bottom,
    ...positions.top,
    ...positions.right,
    ...positions.left,
  ];
}

/** Side of the trigger where a position of `connectedPositions` puts the panel. */
export function connectedSide(position: ConnectedPosition): NOverlayPosition {
  if (position.overlayY === 'bottom') return 'top';
  if (position.overlayY === 'top') return 'bottom';
  return position.overlayX === 'end' ? 'left' : 'right';
}
