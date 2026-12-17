import { Injectable } from '@angular/core';
import { Subject, type Observable } from 'rxjs';

/**
 * Connects `n-terminal` with the code that runs its commands. All the terminals
 * share it. To separate them, add it to the `providers` of the component that
 * contains each one.
 */
@Injectable({ providedIn: 'root' })
export class NTerminalService {
  private readonly commandSubject = new Subject<string>();
  private readonly responseSubject = new Subject<string>();

  /** Commands that users send. */
  readonly commandHandler: Observable<string> =
    this.commandSubject.asObservable();
  /** Responses that terminals show. */
  readonly responseHandler: Observable<string> =
    this.responseSubject.asObservable();

  /** Sends a command, as if a user had typed it. */
  sendCommand(command: string): void {
    if (command) {
      this.commandSubject.next(command);
    }
  }

  /** Shows the response to the last command. */
  sendResponse(response: string): void {
    this.responseSubject.next(response);
  }
}
