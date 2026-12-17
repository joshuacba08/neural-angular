import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

export interface Credentials {
  email: string;
  password: string;
  remember: boolean;
}

export interface AccessGateway {
  signIn(credentials: Credentials): Promise<'authenticated' | 'rejected'>;
  requestReset(email: string): Promise<void>;
}

export const ACCESS_GATEWAY = new InjectionToken<AccessGateway>(
  'AccessGateway',
);

@Injectable()
export class SignInFacade {
  private readonly gateway = inject(ACCESS_GATEWAY);
  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    remember: false,
  });
  readonly state = signal<
    'credentials' | 'recovery' | 'authenticated' | 'sent'
  >('credentials');
  readonly pending = signal(false);
  readonly error = signal('');

  open(recover: boolean) {
    if (this.pending()) return;
    this.error.set('');
    this.form.controls.password.reset();
    this.form.markAsUntouched();
    this.state.set(recover ? 'recovery' : 'credentials');
  }

  async submit() {
    if (this.pending()) return false;
    const recover = this.state() === 'recovery';
    if (!recover && this.state() !== 'credentials') return false;
    this.form.markAllAsTouched();
    if (this.form.controls.email.invalid || (!recover && this.form.invalid))
      return false;
    this.pending.set(true);
    this.error.set('');
    const credentials = this.form.getRawValue();
    this.form.disable();
    try {
      if (recover) {
        await this.gateway.requestReset(credentials.email);
        this.state.set('sent');
      } else if ((await this.gateway.signIn(credentials)) === 'authenticated') {
        this.form.reset();
        this.state.set('authenticated');
        return true;
      } else {
        this.error.set('Check your email and password and try again.');
      }
    } catch {
      this.error.set('Connection failed. Please try again.');
    } finally {
      this.form.enable();
      this.pending.set(false);
    }
    return false;
  }
}
