import { OverlayRef } from '@angular/cdk/overlay';
import { type Observable, Subject, take } from 'rxjs';

export class NDrawerRef<TResult = unknown> {
  private readonly closed = new Subject<TResult | undefined>();
  private readonly detachment;
  private isClosed = false;

  constructor(private readonly overlayRef: OverlayRef) {
    this.detachment = overlayRef
      .detachments()
      .pipe(take(1))
      .subscribe(() => {
        this.isClosed = true;
        this.emitClosed();
      });
  }

  close(result?: TResult): void {
    if (this.isClosed) {
      return;
    }

    this.isClosed = true;
    this.detachment.unsubscribe();
    this.overlayRef.dispose();
    this.emitClosed(result);
  }

  afterClosed(): Observable<TResult | undefined> {
    return this.closed.asObservable();
  }

  private emitClosed(result?: TResult): void {
    this.closed.next(result);
    this.closed.complete();
  }
}
