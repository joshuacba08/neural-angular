import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NCard,
  NIcon,
  NSelectButton,
} from '@neuralangular/angular-ui';
import { FeatureFilterModel, type FeatureItem } from './features.filter';
export * from './features.filter';

@Component({
  selector: 'n-feature-bento',
  imports: [NBadge, NCard, NIcon, NSelectButton],
  styleUrl: '../shared/workspace.css',
  styles: `
    .bento {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .feature-card {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
      transition: border-color 0.16s ease;
    }
    .feature-card:hover {
      border-color: var(--n-color-primary);
    }
    h2 button {
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      letter-spacing: inherit;
      text-align: start;
      cursor: pointer;
      outline: none;
    }
    h2 button::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 13px;
    }
    h2 button:focus-visible::after {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .icon-tile {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 30%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
      color: var(--n-color-primary);
      display: grid;
      place-items: center;
    }
  `,
  templateUrl: './features.html',
})
export class FeatureBento {
  readonly features = input.required<readonly FeatureItem[]>();
  readonly title = input('Features');
  readonly subtitle = input('');
  /** Someone wants to know more about a feature. */
  readonly selected = output<FeatureItem>();
  readonly model = new FeatureFilterModel(this.features);
}
