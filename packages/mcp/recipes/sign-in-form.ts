import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  NButton,
  NCheckbox,
  NInput,
  NMessage,
  NPassword,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-sign-in-form',
  imports: [ReactiveFormsModule, NButton, NCheckbox, NInput, NMessage, NPassword],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <n-input
        label="Email"
        type="email"
        formControlName="email"
        [error]="
          form.controls.email.touched && form.controls.email.invalid
            ? 'Enter a valid email.'
            : undefined
        "
      />
      <n-password
        label="Password"
        formControlName="password"
        [showStrength]="false"
        [error]="
          form.controls.password.touched && form.controls.password.invalid
            ? 'Enter your password.'
            : undefined
        "
      />
      <n-checkbox label="Remember me" formControlName="remember" />
      @if (error()) {
        <n-message severity="error" [text]="error()" />
      }
      <n-button type="submit" fullWidth [loading]="pending()">Sign in</n-button>
    </form>
  `,
  styles: `
    form {
      display: grid;
      gap: 1rem;
      max-width: 24rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInForm {
  readonly signedIn = output<void>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    remember: [false],
  });
  protected readonly pending = signal(false);
  protected readonly error = signal('');

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pending()) return;
    this.pending.set(true);
    this.error.set('');
    try {
      const response = await fetch('/api/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.form.getRawValue()),
      });
      if (response.ok) {
        this.signedIn.emit();
      } else {
        this.error.set(
          response.status === 401
            ? 'The email or the password is not correct.'
            : 'The server could not sign you in. Try again.',
        );
      }
    } catch {
      this.error.set('There is no connection. Try again.');
    } finally {
      this.pending.set(false);
    }
  }
}
