import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NeuralMobileService } from '@neural/angular-mobile';
import {
  NButton,
  NInput,
  NSelect,
  NSwitch,
  NTextarea,
  NToastService,
  type NSelectOption,
} from '@neural/angular-ui';

@Component({
  selector: 'app-form-page',
  imports: [NButton, NInput, NSelect, NSwitch, NTextarea, ReactiveFormsModule],
  template: `
    <form class="page" [formGroup]="form" (ngSubmit)="save()">
      <n-input label="Name" placeholder="Ada" formControlName="name" />
      <n-input
        label="Email"
        type="email"
        placeholder="ada@example.com"
        formControlName="email"
      />
      <n-select label="Role" [options]="roles" formControlName="role" />
      <n-textarea
        label="Notes"
        placeholder="Anything else?"
        [rows]="3"
        formControlName="notes"
      />
      <div class="row">
        <span id="notify-label">Notify me</span>
        <n-switch ariaLabelledby="notify-label" formControlName="notify" />
      </div>
      <n-button type="submit" size="lg" fullWidth [disabled]="form.invalid">
        Save
      </n-button>
    </form>
  `,
  styles: `
    .page {
      display: grid;
      gap: var(--n-space-4);
      padding: var(--n-space-4);
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 48px;
    }
  `,
})
export class FormPage {
  private readonly mobile = inject(NeuralMobileService);
  private readonly toast = inject(NToastService);

  protected readonly roles: readonly NSelectOption[] = [
    { label: 'Developer', value: 'developer' },
    { label: 'Designer', value: 'designer' },
    { label: 'Product', value: 'product' },
  ];

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    role: new FormControl('developer', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
    notify: new FormControl(true, { nonNullable: true }),
  });

  protected save(): void {
    this.mobile.haptic('success');
    this.toast.success(`Saved ${this.form.getRawValue().name}`, {
      position: 'top-center',
    });
  }
}
