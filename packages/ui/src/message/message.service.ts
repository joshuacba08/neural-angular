import { Injectable } from '@angular/core';
import { Subject, type Observable } from 'rxjs';

import type { NToastMessage } from './message.types.js';

/**
 * Shared message bus powering declarative `<n-toast>` containers and dynamic
 * message feeds across an Angular application.
 */
@Injectable({ providedIn: 'root' })
export class NMessageService {
  private readonly messageSubject = new Subject<NToastMessage | NToastMessage[]>();
  private readonly clearSubject = new Subject<string | undefined>();

  readonly messageObserver: Observable<NToastMessage | NToastMessage[]> =
    this.messageSubject.asObservable();
  readonly clearObserver: Observable<string | undefined> =
    this.clearSubject.asObservable();

  add(message: NToastMessage): void {
    this.messageSubject.next(message);
  }

  addAll(messages: NToastMessage[]): void {
    if (messages.length > 0) {
      this.messageSubject.next(messages);
    }
  }

  clear(key?: string): void {
    this.clearSubject.next(key);
  }
}
