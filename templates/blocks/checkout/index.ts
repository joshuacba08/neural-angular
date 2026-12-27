import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NButton,
  NCard,
  NInput,
  NMessage,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import {
  CheckoutMachine,
  type CheckoutAddress,
  type CheckoutOrder,
  type CheckoutStep,
  type DeliveryOption,
} from './checkout.machine';
export * from './checkout.machine';

@Component({
  selector: 'n-express-checkout',
  imports: [CurrencyPipe, NButton, NCard, NInput, NMessage],
  styleUrl: '../shared/workspace.css',
  styles: `
    h1 {
      margin-bottom: 18px;
    }
    h1:focus {
      outline: none;
    }
    .steps {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      margin: 0 0 18px;
      padding: 0 0 14px;
      border-bottom: 1px solid var(--n-border-1);
      color: var(--n-text-2);
      font-size: 13px;
      list-style-position: inside;
    }
    .steps [aria-current] {
      color: var(--n-text-1);
      font-weight: 650;
    }
    .columns {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: 14px 24px;
    }
    fieldset {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 8px;
      padding: 0;
      font-size: 13px;
      font-weight: 600;
    }
    .option {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
      cursor: pointer;
    }
    .option span {
      flex: 1;
    }
    .option small {
      display: block;
    }
    .option input {
      width: 17px;
      height: 17px;
      margin: 0;
      accent-color: var(--n-color-primary);
    }
    .option:has(:checked) {
      border-color: var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 9%, transparent);
    }
    .option:has(:focus-visible) {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .option input:focus-visible {
      outline: none;
    }
    .sum dd {
      text-align: end;
    }
  `,
  templateUrl: './checkout.html',
})
export class ExpressCheckout {
  readonly subtotal = input.required<number>();
  readonly deliveries = input.required<readonly DeliveryOption[]>();
  /** Creates the order and charges it. Reject to show an error. */
  readonly place = input.required<(order: CheckoutOrder) => Promise<void>>();
  readonly currency = input('USD');
  /** An address that the person has already saved. */
  readonly address = input<CheckoutAddress>({
    fullName: '',
    street: '',
    city: '',
  });
  /** Text for the saved card, such as "Visa •••• 4242". */
  readonly payment = input('');
  readonly completed = output<CheckoutOrder>();

  readonly machine = new CheckoutMachine(
    this.address,
    this.deliveries,
    this.subtotal,
  );
  readonly steps: readonly { id: CheckoutStep; label: string }[] = [
    { id: 'shipping', label: 'Shipping' },
    { id: 'review', label: 'Review' },
    { id: 'done', label: 'Done' },
  ];
  private readonly focus = injectStepFocus(this.machine.step);

  next() {
    if (!this.machine.toReview()) this.focus.firstError();
  }

  async confirm() {
    const order = await this.machine.place(this.place());
    if (order) this.completed.emit(order);
  }
}
