import { OverlayRef } from '@angular/cdk/overlay';
import { type Observable, Subject, Subscription, take } from 'rxjs';

import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_DRAWER_MS,
} from '../overlay/overlay-utils.js';

export class NDrawerRef<TResult = unknown> {
  private readonly closed = new Subject<TResult | undefined>();
  private readonly detachment: Subscription;
  private exitSubscription = new Subscription();
  private isClosed = false;

  constructor(private readonly overlayRef: OverlayRef) {
    this.detachment = overlayRef
      .detachments()
      .pipe(take(1))
      .subscribe(() => {
        if (this.isClosed) {
          return;
        }
        this.isClosed = true;
        this.exitSubscription.unsubscribe();
        this.emitClosed();
      });
  }

  close(result?: TResult): void {
    if (this.isClosed) {
      return;
    }

    this.isClosed = true;
    this.detachment.unsubscribe();
    this.emitClosed(result);
    this.exitSubscription = disposeOverlayWithAnimation(
      this.overlayRef,
      N_OVERLAY_EXIT_DRAWER_MS,
    );
  }

  afterClosed(): Observable<TResult | undefined> {
    return this.closed.asObservable();
  }

  private emitClosed(result?: TResult): void {
    this.closed.next(result);
    this.closed.complete();
  }
}
