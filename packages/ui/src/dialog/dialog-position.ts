import type { GlobalPositionStrategy, Overlay } from '@angular/cdk/overlay';

import { safeAreaGap } from '../overlay/safe-area.js';
import type { NDialogPosition } from './dialog.types.js';

/** Returns the CDK position strategy of a dialog. */
export function resolveDialogPositionStrategy(
  overlay: Overlay,
  position: NDialogPosition,
): GlobalPositionStrategy {
  const strategy = overlay.position().global();

  if (position.startsWith('top')) {
    strategy.top(safeAreaGap('top', 24));
  } else if (position.startsWith('bottom')) {
    strategy.bottom(safeAreaGap('bottom', 24));
  } else {
    strategy.centerVertically();
  }

  if (position.endsWith('left')) {
    return strategy.left(safeAreaGap('left', 24));
  }
  if (position.endsWith('right')) {
    return strategy.right(safeAreaGap('right', 24));
  }
  return strategy.centerHorizontally();
}
