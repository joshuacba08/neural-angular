import { Component, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  max,
  maxLength,
  min,
  required,
  submit,
} from '@angular/forms/signals';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NCheckbox } from '../checkbox/checkbox.component.js';
import { NInput } from '../input/input.component.js';
import { NInputNumber } from '../input-number/input-number.component.js';
import { NSelect } from '../select/select.component.js';
import { NTextarea } from '../textarea/textarea.component.js';

@Component({
  selector: 'n-signal-forms-demo',
  imports: [
    FormField,
    NButton,
    NCheckbox,
    NInput,
    NInputNumber,
    NSelect,
    NTextarea,
  ],
  template: `
    <form
      novalidate
      style="display:grid;gap:20px;inline-size:min(420px,100%)"
      (submit)="save($event)"
    >
      <n-input label="Email" [formField]="f.email" />
      <n-select
        label="Plan"
        placeholder="Choose a plan"
        [options]="plans"
        [formField]="f.plan"
      />
      <n-input-number label="Seats" [formField]="f.seats" />
      <n-textarea label="Notes" [formField]="f.notes" />
      <n-checkbox label="I accept the terms" [formField]="f.terms" />
      <n-button type="submit">Create account</n-button>
      <span role="status">{{ done() ? 'Account created' : '' }}</span>
    </form>
  `,
})
class SignalFormsDemo {
  protected readonly plans = [
    { label: 'Basic', value: 'basic' },
    { label: 'Team', value: 'team' },
  ];
  protected readonly account = signal({
    email: '',
    plan: '',
    seats: 1,
    notes: '',
    terms: false,
  });
  protected readonly f = form(this.account, (path) => {
    required(path.email);
    email(path.email);
    required(path.plan, { message: 'Choose a plan' });
    min(path.seats, 1);
    max(path.seats, 20);
    maxLength(path.notes, 80);
    required(path.terms, { message: 'Accept the terms to continue' });
  });
  protected readonly done = signal(false);

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const saved = await submit(this.f, async () => undefined);
    this.done.set(saved);
    if (!saved) {
      this.f().errorSummary()[0]?.fieldTree().focusBoundControl();
    }
  }
}

const meta: Meta = {
  title: 'Forms/Signal Forms',
  tags: ['!autodocs'],
  decorators: [moduleMetadata({ imports: [SignalFormsDemo] })],
  render: () => ({ template: `<n-signal-forms-demo />` }),
};

export default meta;

/** Leave a field empty, or press the button, to see the errors. */
export const Account: StoryObj = {};
