import { Component } from '@angular/core';
import { apiResource } from '@neuralangular/angular-api/angular';
import { getProduct } from '../contracts/get-product.contract';

@Component({
  selector: 'app-root',
  template: `
    @if (product.hasValue()) {
      <p id="product">
        {{ product.value().name }} · {{ product.value().price }}
      </p>
    }
  `,
})
export class App {
  readonly product = apiResource(getProduct, () => ({ params: { id: '42' } }));
}
