import { Component, computed, inject, input, output } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NStep,
  NStepper,
  NCheckbox,
  NInput,
  NMessage,
  NPassword,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import { RegistrationStore } from './registration.store';

@Component({
  selector: 'n-sign-up',
  imports: [
    ReactiveFormsModule,
    NButton,
    NStep,
    NStepper,
    NCheckbox,
    NInput,
    NMessage,
    NPassword,
  ],
  providers: [RegistrationStore],
  templateUrl: './sign-up.html',
  styleUrl: '../shared/auth.css',
})
export class SignUp {
  readonly registration = inject(RegistrationStore);
  readonly fields = this.registration.form.controls;
  readonly termsUrl = input.required<string>();
  readonly confirmationRequired = output<string>();

  private readonly screen = computed(() =>
    // The review stays on the screen while the account is created.
    this.registration.step() === 'submitting'
      ? 'review'
      : this.registration.step(),
  );
  private readonly focus = injectStepFocus(this.screen);

  review() {
    this.registration.review();
    if (this.registration.step() === 'details') this.focus.firstError();
  }

  async confirm() {
    if (await this.registration.confirm())
      this.confirmationRequired.emit(this.fields.email.value);
  }
}
