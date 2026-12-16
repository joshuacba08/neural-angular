import { OverlayRef } from '@angular/cdk/overlay';
import { Subscription, timer } from 'rxjs';

import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
} from '../overlay/overlay-utils.js';

export class NToastRef {
  private timerSubscription = new Subscription();
  private dismissed = false;

  constructor(private readonly overlayRef: OverlayRef) {}

  dismiss(): void {
    if (this.dismissed) {
      return;
    }

    this.dismissed = true;
    this.timerSubscription.unsubscribe();
    this.timerSubscription = new Subscription();
    disposeOverlayWithAnimation(this.overlayRef, N_OVERLAY_EXIT_FAST_MS);
  }

  startAutoDismiss(duration: number): void {
    if (duration <= 0) {
      return;
    }

    this.timerSubscription.unsubscribe();
    this.timerSubscription = timer(duration).subscribe(() => this.dismiss());
  }
}
