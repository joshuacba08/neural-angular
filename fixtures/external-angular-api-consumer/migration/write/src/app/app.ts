import { Component, computed, signal } from '@angular/core';
import {
  apiMutation,
  apiResource,
  toApiError,
} from '@neuralangular/angular-api/angular';
import { createProduct } from '../contracts/create-product.contract';
import { getProduct } from '../contracts/get-product.contract';

@Component({
  selector: 'app-root',
  template: `
    @if (failure()) {
      <p id="failure">The product could not be loaded.</p>
    } @else if (product.hasValue()) {
      <p id="product">
        {{ product.value().name }} · {{ product.value().price }}
      </p>
    }
    <button (click)="save()" [disabled]="pending()">Add a pencil</button>
    <p id="message" role="status">{{ message() }}</p>
  `,
})
export class App {
  private readonly create = apiMutation(createProduct);
  readonly product = apiResource(getProduct, () => ({ params: { id: '42' } }));
  readonly failure = computed(() => toApiError(this.product.error()));
  readonly pending = signal(false);
  readonly message = signal('');

  async save(): Promise<void> {
    this.pending.set(true);
    try {
      const { name } = await this.create({
        body: { name: 'Pencil', price: 1 },
      });
      this.message.set(`${name} was saved.`);
    } catch (caught) {
      // After a network error or a 5xx, the server may have saved it already.
      this.message.set(
        toApiError(caught, createProduct)?.kind === 'domain'
          ? 'This name is already in use.'
          : 'We could not confirm the save.',
      );
    } finally {
      this.pending.set(false);
    }
  }
}
