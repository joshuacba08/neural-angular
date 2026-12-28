import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NButton,
  NCard,
  NCardContent,
  NCardFooter,
  NCardHeader,
  NCardTitle,
} from '@neural/angular-ui';
import type { Product } from '../contracts/products.contract';
import { RouteShell } from './route-pages';

export type ProductProblem = 'missing' | 'incompatible' | 'failed';

/** The page without its data access, so both versions show the same thing. */
@Component({
  selector: 'example-product-view',
  imports: [
    CurrencyPipe,
    RouteShell,
    RouterLink,
    NButton,
    NCard,
    NCardContent,
    NCardFooter,
    NCardHeader,
    NCardTitle,
  ],
  template: `
    <example-route-shell
      [title]="title()"
      [description]="description()"
      [mode]="mode()"
      cache="private, no-store"
    >
      <nav class="product-links" aria-label="Sample products">
        @for (sample of samples; track sample.id) {
          <a [routerLink]="[base(), sample.id]">{{ sample.label }}</a>
        }
      </nav>
      <n-card>
        <div aria-live="polite" data-testid="product">
          @if (problem(); as problem) {
            <n-card-content>
              @switch (problem) {
                @case ('missing') {
                  This product does not exist.
                }
                @case ('incompatible') {
                  The server sent a product this version cannot read.
                }
                @case ('failed') {
                  The product could not be loaded.
                }
              }
            </n-card-content>
            @if (problem !== 'missing') {
              <n-card-footer>
                <n-button variant="secondary" (click)="retry.emit()"
                  >Try again</n-button
                >
              </n-card-footer>
            }
          } @else if (product(); as product) {
            <n-card-header>
              <n-card-title>{{ product.name }}</n-card-title>
            </n-card-header>
            <n-card-content>{{ product.price | currency }}</n-card-content>
          } @else {
            <n-card-content>Loading product…</n-card-content>
          }
        </div>
      </n-card>
    </example-route-shell>
  `,
  styles: `
    .product-links {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }
  `,
})
export class ProductView {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly base = input.required<string>();
  readonly mode = input('CSR / HttpClient');
  readonly product = input.required<Product | undefined>();
  readonly problem = input.required<ProductProblem | undefined>();
  readonly retry = output();

  readonly samples = [
    { id: '42', label: 'Available' },
    { id: '404', label: 'Missing' },
    { id: 'slow', label: 'Slow' },
    { id: 'flaky', label: 'Fails once' },
    { id: 'broken', label: 'Wrong price type' },
  ];
}
