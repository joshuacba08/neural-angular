import { signal } from '@angular/core';

export interface LandingFaq {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export class LaunchLandingController {
  readonly email = signal('');
  readonly joinedEmail = signal<string | null>(null);
  readonly error = signal('');
  readonly openFaqId = signal<string | null>(null);

  toggleFaq(id: string) {
    this.openFaqId.update((current) => (current === id ? null : id));
  }

  joinWaitlist(): string | null {
    const value = this.email().trim();
    if (!value || !value.includes('@') || !value.includes('.')) {
      this.error.set('Enter a valid work email address.');
      return null;
    }
    this.error.set('');
    this.joinedEmail.set(value);
    this.email.set('');
    return value;
  }
}
