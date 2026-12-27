import type { GlobalPositionStrategy, Overlay } from '@angular/cdk/overlay';

import type { PhysicalPosition } from '../overlay/direction.js';
import type { NDrawerPosition } from './drawer.types.js';

/** Returns the CDK position strategy of a drawer. */
export function resolveDrawerPositionStrategy(
  overlay: Overlay,
  position: PhysicalPosition<NDrawerPosition>,
): GlobalPositionStrategy {
  const strategy = overlay.position().global();

  if (position === 'left') {
    return strategy.left('0').top('0').bottom('0');
  }

  if (position === 'top') {
    return strategy.top('0').left('0').right('0');
  }

  if (position === 'bottom') {
    return strategy.bottom('0').left('0').right('0');
  }

  if (position === 'full') {
    return strategy.top('0').bottom('0').left('0').right('0');
  }

  return strategy.right('0').top('0').bottom('0');
}

/** Width of the overlay. A drawer at the side has its own width. */
export function drawerOverlayWidth(
  position: PhysicalPosition<NDrawerPosition>,
): string {
  return position === 'left' || position === 'right' ? '' : '100%';
}
