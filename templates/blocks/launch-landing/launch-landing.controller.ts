import { signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export interface LandingFaq {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface LandingPillar {
  readonly icon: NIconName;
  readonly title: string;
  readonly description: string;
}

export class LaunchLandingController {
  private readonly emailState = signal('');
  private readonly joinedState = signal(false);
  private readonly joiningState = signal(false);
  private readonly errorState = signal('');
  private readonly openState = signal<string | null>(null);

  readonly email = this.emailState.asReadonly();
  readonly joined = this.joinedState.asReadonly();
  readonly joining = this.joiningState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly openFaqId = this.openState.asReadonly();

  write(email: string) {
    this.emailState.set(email);
    this.errorState.set('');
  }

  toggleFaq(id: string) {
    this.openState.update((current) => (current === id ? null : id));
  }

  /** Returns the email that joined, or null if there is an error. */
  async join(save: (email: string) => Promise<void>) {
    const email = this.email().trim();
    if (this.joining()) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorState.set('Enter an email like name@company.com.');
      return null;
    }
    this.joiningState.set(true);
    this.errorState.set('');
    try {
      await save(email);
      this.joinedState.set(true);
      return email;
    } catch {
      this.errorState.set('It did not work. Please try again.');
      return null;
    } finally {
      this.joiningState.set(false);
    }
  }
}
