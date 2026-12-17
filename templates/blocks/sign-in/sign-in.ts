import { Component, inject, output } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NCheckbox,
  NInput,
  NMessage,
  NPassword,
} from '@neuralangular/angular-ui';
import { SignInFacade } from './sign-in.facade';

@Component({
  selector: 'n-sign-in',
  imports: [
    ReactiveFormsModule,
    NButton,
    NCheckbox,
    NInput,
    NMessage,
    NPassword,
  ],
  providers: [SignInFacade],
  templateUrl: './sign-in.html',
  styleUrl: '../shared/auth.css',
})
export class SignIn {
  readonly access = inject(SignInFacade);
  readonly fields = this.access.form.controls;
  readonly authenticated = output<void>();

  async submit() {
    if (await this.access.submit()) this.authenticated.emit();
  }
}
