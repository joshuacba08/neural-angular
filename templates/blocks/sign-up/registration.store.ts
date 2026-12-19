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
  private readonly stepState = signal<Step>('details');
  private readonly errorState = signal('');
  readonly step = this.stepState.asReadonly();
  readonly error = this.errorState.asReadonly();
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
    this.errorState.set('');
    this.stepState.set('review');
  }

  edit() {
    if (this.step() !== 'review') return;
    this.errorState.set('');
    this.stepState.set('details');
  }

  restart() {
    if (this.step() !== 'confirmation') return;
    this.form.reset();
    this.stepState.set('details');
  }

  async confirm() {
    if (this.step() !== 'review' || this.form.invalid) return false;
    this.stepState.set('submitting');
    this.errorState.set('');
    const account = this.form.getRawValue();
    try {
      const result = await this.gateway.register({
        ...account,
        name: account.name.trim(),
      });
      if (result === 'account-exists') {
        this.errorState.set('This email is already registered. Try signing in.');
        this.stepState.set('details');
        return false;
      }
      this.form.controls.password.reset();
      this.stepState.set('confirmation');
      return true;
    } catch {
      this.errorState.set('Unable to register. Try again or edit your details.');
      this.stepState.set('review');
      return false;
    }
  }
}
