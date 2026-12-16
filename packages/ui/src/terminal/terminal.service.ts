import { Injectable } from '@angular/core';
import { Subject, type Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NTerminalService {
  private readonly commandSubject = new Subject<string>();
  private readonly responseSubject = new Subject<string>();

  readonly commandHandler: Observable<string> = this.commandSubject.asObservable();
  readonly responseHandler: Observable<string> = this.responseSubject.asObservable();

  sendCommand(command: string): void {
    if (command) {
      this.commandSubject.next(command);
    }
  }

  sendResponse(response: string): void {
    this.responseSubject.next(response);
  }
}
