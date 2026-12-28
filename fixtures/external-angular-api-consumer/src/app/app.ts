import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';

interface Product {
  id: string;
  name: string;
  price: number;
}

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
  readonly product = httpResource<Product>(() => '/api/products/42');
}
