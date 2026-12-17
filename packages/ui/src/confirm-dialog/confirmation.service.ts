import { Injectable } from '@angular/core';
import { Subject, type Observable } from 'rxjs';

import type { NConfirmation } from './confirmation.types.js';

/** Opens the confirmation of an `n-confirm-dialog` or `n-confirm-popup` that is in the page. */
@Injectable({ providedIn: 'root' })
export class NConfirmationService {
  private readonly requireConfirmationSubject = new Subject<NConfirmation>();
  private readonly closeSubject = new Subject<string | undefined>();

  readonly requireConfirmation$: Observable<NConfirmation> =
    this.requireConfirmationSubject.asObservable();
  readonly close$: Observable<string | undefined> = this.closeSubject.asObservable();

  confirm(confirmation: NConfirmation): this {
    this.requireConfirmationSubject.next(confirmation);
    return this;
  }

  close(key?: string): void {
    this.closeSubject.next(key);
  }
}
