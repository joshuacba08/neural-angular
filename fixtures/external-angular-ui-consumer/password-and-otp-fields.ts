import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NButton, NInputOtp, NPassword } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-password-and-otp-fields',
  imports: [NButton, NInputOtp, NPassword, ReactiveFormsModule],
  template: `
    <section aria-label="Password settings">
      <n-password
        label="Test password"
        [formControl]="password"
        (valueChange)="passwordEdits.set(passwordEdits() + 1)"
      />
      <output aria-label="Password value">{{
        password.value ?? '(null)'
      }}</output>
      <output aria-label="Password touched">{{ password.touched }}</output>
      <output aria-label="Password edits">{{ passwordEdits() }}</output>
      <n-button (click)="password.setValue('2026ExamplePassword')"
        >Write password</n-button
      >
      <n-button (click)="password.reset()">Reset password</n-button>
      <n-button (click)="password.disable()">Disable password</n-button>
      <n-button (click)="password.enable()">Enable password</n-button>
    </section>
    <n-password
      label="Standalone password"
      [value]="standalonePassword()"
      (valueChange)="standalonePassword.set($event)"
    />
    <output aria-label="Standalone password value">{{
      standalonePassword()
    }}</output>

    <form [formGroup]="verification" aria-label="Code settings">
      <n-input-otp
        ariaLabel="Test code"
        [length]="4"
        formControlName="code"
        (valueChange)="codeEdits.set(codeEdits() + 1)"
        (completed)="
          lastCompleted.set($event); completions.set(completions() + 1)
        "
      />
      <output aria-label="Code value">{{ code.value ?? '(null)' }}</output>
      <output aria-label="Code touched">{{ code.touched }}</output>
      <output aria-label="Code edits">{{ codeEdits() }}</output>
      <output aria-label="Completed code">{{ lastCompleted() }}</output>
      <output aria-label="Code completions">{{ completions() }}</output>
      <n-button (click)="code.setValue('0088')">Write code</n-button>
      <n-button (click)="code.reset()">Reset code</n-button>
      <n-button (click)="code.disable()">Disable code</n-button>
      <n-button (click)="code.enable()">Enable code</n-button>
    </form>
    <n-input-otp
      ariaLabel="Standalone code"
      [length]="2"
      [value]="standaloneCode()"
      (valueChange)="standaloneCode.set($event)"
      (completed)="standaloneCompleted.set($event)"
    />
    <output aria-label="Standalone code value">{{ standaloneCode() }}</output>
    <output aria-label="Standalone completed code">{{
      standaloneCompleted()
    }}</output>
  `,
})
export class PasswordAndOtpFields {
  protected readonly password = new FormControl('weak', { updateOn: 'blur' });
  protected readonly passwordEdits = signal(0);
  protected readonly standalonePassword = signal('standalone');

  protected readonly code = new FormControl('01', { updateOn: 'blur' });
  protected readonly verification = new FormGroup({ code: this.code });
  protected readonly codeEdits = signal(0);
  protected readonly lastCompleted = signal('');
  protected readonly completions = signal(0);
  protected readonly standaloneCode = signal('9');
  protected readonly standaloneCompleted = signal('');
}
