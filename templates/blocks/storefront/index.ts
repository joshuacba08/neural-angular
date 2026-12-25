import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard } from '@neuralangular/angular-ui';
import {
  StorefrontController,
  type StorefrontCollection,
} from './storefront.controller';
export * from './storefront.controller';

@Component({
  selector: 'n-storefront-hero',
  imports: [CurrencyPipe, NBadge, NButton, NCard],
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
      position: relative;
      height: 158px;
      overflow: hidden;
      border-bottom: 1px solid var(--n-border-1);
    }
    .drop-media::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(6, 6, 14, 0.55), transparent 55%);
      pointer-events: none;
    }
    .drop-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.5s cubic-bezier(0.2, 0, 0, 1);
    }
    .drop-card:hover .drop-media img {
      transform: scale(1.06);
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
  readonly quickAdded = output<{ item: string; finish: string; price: number }>();

  readonly controller = new StorefrontController(this.collections);

  quickAdd() {
    const col = this.controller.activeCollection();
    if (!col) return;
    this.quickAdded.emit({
      item: col.featuredName,
      finish: this.controller.activeFinish(),
      price: col.price,
    });
  }
}
