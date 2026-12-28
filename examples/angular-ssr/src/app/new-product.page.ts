import { CurrencyPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import {
  NButton,
  NCard,
  NCardContent,
  NCardHeader,
  NCardTitle,
} from '@neural/angular-ui';
import {
  apiMutation,
  apiResource,
  toApiError,
} from '@neuralangular/angular-api/angular';
import {
  createProduct,
  listProducts,
} from '../contracts/product-store.contract';
import { RouteShell } from './route-pages';

@Component({
  selector: 'example-new-product-page',
  imports: [
    CurrencyPipe,
    RouteShell,
    NButton,
    NCard,
    NCardContent,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      title="New product"
      description="Submitting the form sends one write. Rendering, hydration and reloading the list send none."
      mode="SSR / explicit write"
      cache="private, no-store"
    >
      <section class="grid two">
        <n-card>
          <n-card-header><n-card-title>Create</n-card-title></n-card-header>
          <n-card-content>
            <form
              (submit)="save($event, name.value, price.valueAsNumber)"
              [attr.aria-busy]="pending()"
            >
              <label for="product-name">Name</label>
              <input
                id="product-name"
                #name
                type="text"
                maxlength="80"
                required
              />
              <label for="product-price">Price</label>
              <input
                id="product-price"
                #price
                type="number"
                min="0"
                step="0.01"
                required
              />
              <n-button type="submit" [disabled]="pending()">Save</n-button>
            </form>
            <p role="status" data-testid="save-result">{{ message() }}</p>
          </n-card-content>
        </n-card>
        <n-card>
          <n-card-header><n-card-title>Saved</n-card-title></n-card-header>
          <n-card-content>
            <ul data-testid="saved-products">
              @if (products.hasValue()) {
                @for (product of products.value(); track product.id) {
                  <li>{{ product.name }} · {{ product.price | currency }}</li>
                } @empty {
                  <li>No products yet.</li>
                }
              } @else {
                <li>
                  {{
                    products.error() ? 'The list is unavailable.' : 'Loading…'
                  }}
                </li>
              }
            </ul>
            <n-button variant="secondary" (click)="products.reload()"
              >Reload list</n-button
            >
          </n-card-content>
        </n-card>
      </section>
    </example-route-shell>
  `,
  styles: `
    form {
      display: grid;
      gap: 8px;
    }
  `,
})
export class NewProductPage {
  private readonly create = apiMutation(createProduct);
  readonly products = apiResource(listProducts);
  readonly pending = signal(false);
  private readonly saved = signal('');
  private readonly failure = signal<unknown>(undefined);

  readonly message = computed(() => {
    const error = toApiError(this.failure(), createProduct);
    if (!error) return this.saved() && `${this.saved()} was saved.`;
    if (error.kind === 'domain') return 'Another product has this name.';
    if (error.kind === 'http' && error.status < 500) {
      if (error.code === 'invalid_body') return 'Check the name and the price.';
      if (error.status === 429) return 'Too many attempts. Wait a minute.';
      return 'The product was not saved.';
    }
    // The server may have written before the failure, so do not send it again.
    return 'We could not confirm the save. Check the list before trying again.';
  });

  async save(event: Event, name: string, price: number): Promise<void> {
    event.preventDefault();
    if (this.pending()) return;
    this.pending.set(true);
    this.failure.set(undefined);
    this.saved.set('');
    try {
      const product = await this.create({ body: { name, price } });
      this.saved.set(product.name);
    } catch (error) {
      this.failure.set(error);
    } finally {
      this.pending.set(false);
      this.products.reload();
    }
  }
}
