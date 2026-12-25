import { Component, input, output } from '@angular/core';
import { NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import { FeatureFilterModel, type FeatureItem } from './features.filter';
export * from './features.filter';

@Component({
  selector: 'n-feature-bento',
  imports: [NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .bento {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
    }
    .feature-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
      cursor: pointer;
      text-align: left;
      font: inherit;
      color: inherit;
    }
    .feature-card.is-selected {
      border-color: var(--n-color-primary);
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
  readonly selected = output<FeatureItem>();
  readonly model = new FeatureFilterModel(this.features);

  choose(item: FeatureItem) {
    this.model.select(item.id);
    this.selected.emit(item);
  }
}
