import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NButton,
  NCard,
  NSelectButton,
  NTabItem,
  NTabPanel,
  NTabs,
} from '@neuralangular/angular-ui';
import {
  StorefrontController,
  type StorefrontCollection,
} from './storefront.controller';
export * from './storefront.controller';

@Component({
  selector: 'n-storefront-hero',
  imports: [
    CurrencyPipe,
    NButton,
    NCard,
    NSelectButton,
    NTabItem,
    NTabPanel,
    NTabs,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .sf-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      gap: 20px;
      align-items: stretch;
    }
    .copy {
      display: flex;
      flex-direction: column;
      gap: 14px;
      justify-content: center;
    }
    .drop-card {
      border-radius: 16px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 26%, var(--n-border-1));
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      box-shadow: 0 18px 40px -20px rgba(0, 0, 0, 0.42);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .drop-media {
      height: 170px;
      overflow: hidden;
      border-bottom: 1px solid var(--n-border-1);
    }
    .drop-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .drop-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .drop-price {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    :host-context([data-n-theme='light']) .drop-card {
      box-shadow: 0 14px 30px -20px rgba(15, 23, 42, 0.3);
    }
    @container (max-width: 580px) {
      .sf-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './storefront.html',
})
export class StorefrontHero {
  readonly collections = input.required<readonly StorefrontCollection[]>();
  readonly currency = input('USD');
  /** Short text under the description, such as your shipping terms. */
  readonly note = input('');
  readonly quickAdded = output<{
    collectionId: string;
    item: string;
    finish: string;
    price: number;
  }>();

  readonly controller = new StorefrontController(this.collections);

  quickAdd() {
    const col = this.controller.activeCollection();
    if (!col) return;
    this.quickAdded.emit({
      collectionId: col.id,
      item: col.featuredName,
      finish: this.controller.activeFinish(),
      price: col.price,
    });
  }
}
