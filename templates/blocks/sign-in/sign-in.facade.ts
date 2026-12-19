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
  private readonly screenState = signal<
    'credentials' | 'recovery' | 'authenticated' | 'sent'
  >('credentials');
  private readonly pendingState = signal(false);
  private readonly errorState = signal('');
  readonly state = this.screenState.asReadonly();
  readonly pending = this.pendingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  open(recover: boolean) {
    if (this.pending()) return;
    this.errorState.set('');
    this.form.controls.password.reset();
    this.form.markAsUntouched();
    this.screenState.set(recover ? 'recovery' : 'credentials');
  }

  async submit() {
    if (this.pending()) return false;
    const recover = this.state() === 'recovery';
    if (!recover && this.state() !== 'credentials') return false;
    this.form.markAllAsTouched();
    if (this.form.controls.email.invalid || (!recover && this.form.invalid))
      return false;
    this.pendingState.set(true);
    this.errorState.set('');
    const credentials = this.form.getRawValue();
    this.form.disable();
    try {
      if (recover) {
        await this.gateway.requestReset(credentials.email);
        this.screenState.set('sent');
      } else if ((await this.gateway.signIn(credentials)) === 'authenticated') {
        this.form.reset();
        this.screenState.set('authenticated');
        return true;
      } else {
        this.errorState.set('Check your email and password and try again.');
      }
    } catch {
      this.errorState.set('Connection failed. Please try again.');
    } finally {
      this.form.enable();
      this.pendingState.set(false);
    }
    return false;
  }
}
