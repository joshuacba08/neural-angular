import { Component, inject, input, OnChanges, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NInput,
  NMessage,
} from '@neuralangular/angular-ui';
import { CheckoutMachine, type CheckoutOrder } from './checkout.machine';
export * from './checkout.machine';

@Component({
  selector: 'n-express-checkout',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NInput, NMessage],
  providers: [CheckoutMachine],
  styleUrl: '../shared/workspace.css',
  styles: `
    .steps {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 14px;
    }
    .box {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      font-size: 13.5px;
      color: var(--n-text-2);
    }
    .row.total {
      padding-top: 10px;
      border-top: 1px solid var(--n-border-1);
      font-size: 16px;
      font-weight: 700;
      color: var(--n-text-1);
    }
  `,
  templateUrl: './checkout.html',
})
export class ExpressCheckout implements OnChanges {
  readonly subtotal = input(205);
  readonly currency = input('USD');
  readonly completed = output<CheckoutOrder>();
  readonly machine = inject(CheckoutMachine);

  ngOnChanges() {
    this.machine.setSubtotal(this.subtotal());
  }

  confirm() {
    this.completed.emit(this.machine.placeOrder());
  }
}
