import { importProvidersFrom, type EnvironmentProviders } from '@angular/core';
import type { Direction } from '@angular/cdk/bidi';
import { OverlayModule, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { Subscription, timer } from 'rxjs';

import { physicalPosition, type PhysicalPosition } from './direction.js';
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

type ScreenSide = PhysicalPosition<NOverlayPosition>;

/** Returns the CDK positions of an overlay, with fallbacks for when it does not fit. */
export function connectedPositions(
  position: NOverlayPosition,
  direction: Direction,
): ConnectedPosition[] {
  const side = physicalPosition(position, direction);
  // The CDK counts from the start of the text.
  const [left, right] =
    direction === 'rtl'
      ? (['end', 'start'] as const)
      : (['start', 'end'] as const);
  const positions: Record<ScreenSide, ConnectedPosition[]> = {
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
        originX: left,
        originY: 'center',
        overlayX: right,
        overlayY: 'center',
        offsetX: -8,
      },
    ],
    right: [
      {
        originX: right,
        originY: 'center',
        overlayX: left,
        overlayY: 'center',
        offsetX: 8,
      },
    ],
  };

  const opposite: Record<ScreenSide, ScreenSide> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left',
  };

  return [
    ...positions[side],
    ...positions[opposite[side]],
    ...positions.bottom,
    ...positions.top,
    ...positions.right,
    ...positions.left,
  ];
}

/** Side of the trigger where a position of `connectedPositions` puts the panel. */
export function connectedSide(
  position: ConnectedPosition,
  direction: Direction,
): ScreenSide {
  if (position.overlayY === 'bottom') return 'top';
  if (position.overlayY === 'top') return 'bottom';
  return (position.overlayX === 'end') === (direction === 'ltr')
    ? 'left'
    : 'right';
}
