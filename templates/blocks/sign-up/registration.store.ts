import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

export interface Registration {
  name: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
}

export interface RegistrationGateway {
  register(
    account: Registration,
  ): Promise<'confirmation-required' | 'account-exists'>;
}

export const REGISTRATION_GATEWAY = new InjectionToken<RegistrationGateway>(
  'RegistrationGateway',
);

type Step = 'details' | 'review' | 'submitting' | 'confirmation';

@Injectable()
export class RegistrationStore {
  private readonly gateway = inject(REGISTRATION_GATEWAY);
  private readonly current = signal<Step>('details');
  readonly step = this.current.asReadonly();
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    acceptedTerms: [false, Validators.requiredTrue],
  });

  review() {
    if (this.step() !== 'details') return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.error.set('');
    this.current.set('review');
  }

  edit() {
    if (this.step() !== 'review') return;
    this.error.set('');
    this.current.set('details');
  }

  restart() {
    if (this.step() !== 'confirmation') return;
    this.form.reset();
    this.current.set('details');
  }

  async confirm() {
    if (this.step() !== 'review' || this.form.invalid) return false;
    this.current.set('submitting');
    this.error.set('');
    const account = this.form.getRawValue();
    try {
      const result = await this.gateway.register({
        ...account,
        name: account.name.trim(),
      });
      if (result === 'account-exists') {
        this.error.set('This email is already registered. Try signing in.');
        this.current.set('details');
        return false;
      }
      this.form.controls.password.reset();
      this.current.set('confirmation');
      return true;
    } catch {
      this.error.set('Unable to register. Try again or edit your details.');
      this.current.set('review');
      return false;
    }
  }
}
