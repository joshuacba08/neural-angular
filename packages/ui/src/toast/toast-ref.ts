import { OverlayRef } from '@angular/cdk/overlay';

import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
} from '../overlay/overlay-utils.js';
import { Countdown } from './countdown.js';

export class NToastRef {
  private countdown: Countdown | undefined;
  private dismissed = false;

  constructor(private readonly overlayRef: OverlayRef) {}

  dismiss(): void {
    if (this.dismissed) {
      return;
    }

    this.dismissed = true;
    this.countdown?.stop();
    disposeOverlayWithAnimation(this.overlayRef, N_OVERLAY_EXIT_FAST_MS);
  }

  startAutoDismiss(duration: number): void {
    if (duration <= 0) {
      return;
    }

    this.countdown?.stop();
    this.countdown = new Countdown(duration, () => this.dismiss());
    this.countdown.start();
  }

  /** Stops the time while the user reads the toast. */
  pause(): void {
    this.countdown?.pause();
  }

  /** Continues with the time that was left. */
  resume(): void {
    if (!this.dismissed) this.countdown?.start();
  }
}
