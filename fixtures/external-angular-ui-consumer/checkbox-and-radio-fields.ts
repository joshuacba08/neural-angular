import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  NButton,
  NCheckbox,
  NRadioGroup,
  type NRadioOption,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-checkbox-and-radio-fields',
  imports: [NButton, NCheckbox, NRadioGroup, ReactiveFormsModule],
  template: `
    <form [formGroup]="checkout" aria-label="Checkout form">
      <n-checkbox
        label="Accept terms"
        formControlName="terms"
        (checkedChange)="termsEdits.set(termsEdits() + 1)"
      />
      <output aria-label="Terms form value">{{ terms.value }}</output>
      <output aria-label="Terms valid">{{ terms.valid }}</output>
      <output aria-label="Terms touched">{{ terms.touched }}</output>
      <output aria-label="Terms edit count">{{ termsEdits() }}</output>
      <n-button (click)="terms.setValue(true)">Set terms</n-button>
      <n-button (click)="terms.reset()">Reset terms</n-button>
      <n-button (click)="terms.disable()">Disable terms</n-button>
      <n-button (click)="terms.enable()">Enable terms</n-button>

      <n-radio-group
        label="Delivery method"
        [options]="deliveryOptions"
        formControlName="delivery"
        (valueChange)="lastDelivery.set($event)"
      />
      <output aria-label="Delivery form value">{{
        delivery.value ?? '(none)'
      }}</output>
      <output aria-label="Delivery value type">{{
        valueType(delivery.value)
      }}</output>
      <output aria-label="Delivery valid">{{ delivery.valid }}</output>
      <output aria-label="Delivery touched">{{ delivery.touched }}</output>
      <output aria-label="Delivery event">{{
        lastDelivery() ?? '(none)'
      }}</output>
      <n-button (click)="delivery.setValue(0)">Set delivery</n-button>
      <n-button (click)="delivery.reset()">Reset delivery</n-button>
      <n-button (click)="delivery.disable()">Disable delivery</n-button>
      <n-button (click)="delivery.enable()">Enable delivery</n-button>
      <n-radio-group
        label="Receipt format"
        [options]="receiptOptions"
        formControlName="receipt"
      />
    </form>
    <section aria-label="Standalone choices">
      <n-checkbox label="Remember options" [(checked)]="remember" />
      <n-radio-group
        label="Preferred receipt"
        [options]="receiptOptions"
        [(value)]="preferredReceipt"
      />
      <output aria-label="Remember value">{{ remember() }}</output>
      <output aria-label="Preferred receipt value">{{
        preferredReceipt()
      }}</output>
    </section>
  `,
})
export class CheckboxAndRadioFields {
  protected readonly terms = new FormControl(false, {
    nonNullable: true,
    validators: Validators.requiredTrue,
    updateOn: 'blur',
  });
  protected readonly delivery = new FormControl(0, {
    validators: Validators.required,
    updateOn: 'blur',
  });
  protected readonly receipt = new FormControl(false, { nonNullable: true });
  protected readonly checkout = new FormGroup({
    terms: this.terms,
    delivery: this.delivery,
    receipt: this.receipt,
  });
  protected readonly deliveryOptions: readonly NRadioOption<number>[] = [
    { value: 0, label: 'Standard' },
    { value: 2, label: 'Express', disabled: true },
    { value: 1, label: 'Pickup' },
  ];
  protected readonly receiptOptions: readonly NRadioOption<boolean>[] = [
    { value: false, label: 'Printed' },
    { value: true, label: 'Email' },
  ];
  protected readonly termsEdits = signal(0);
  protected readonly lastDelivery = signal<number | null>(null);
  protected readonly remember = signal(false);
  protected readonly preferredReceipt = signal<boolean | null>(true);

  protected valueType(value: unknown): string {
    return typeof value;
  }
}
