import type { Direction } from '@angular/cdk/bidi';
import type { GlobalPositionStrategy, Overlay } from '@angular/cdk/overlay';

import { physicalPosition } from '../overlay/direction.js';
import { safeAreaGap } from '../overlay/safe-area.js';
import type { NDialogPosition } from './dialog.types.js';

/** Returns the CDK position strategy of a dialog. */
export function resolveDialogPositionStrategy(
  overlay: Overlay,
  position: NDialogPosition,
  direction: Direction,
): GlobalPositionStrategy {
  const strategy = overlay.position().global();
  const place = physicalPosition(position, direction);

  if (place.startsWith('top')) {
    strategy.top(safeAreaGap('top', 24));
  } else if (place.startsWith('bottom')) {
    strategy.bottom(safeAreaGap('bottom', 24));
  } else {
    strategy.centerVertically();
  }

  if (place.endsWith('left')) {
    return strategy.left(safeAreaGap('left', 24));
  }
  if (place.endsWith('right')) {
    return strategy.right(safeAreaGap('right', 24));
  }
  return strategy.centerHorizontally();
}
