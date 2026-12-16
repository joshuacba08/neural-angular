import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import {
  NFilterMatchMode,
  NFilterService,
  createFilteredSignal,
  type NFilterMatchModeName,
} from './filter.service.js';

@Component({
  selector: 'n-filter-service-demo',
  standalone: true,
  template: `
    <div style="width: 620px; max-width: 100%; border-radius: 14px; border: 1px solid var(--n-border-1); background: var(--n-surface-2); overflow: hidden;">
      <div style="display: flex; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--n-border-0); background: var(--n-surface-3); flex-wrap: wrap;">
        <input
          type="text"
          [value]="query()"
          placeholder="Try 'gemni' with fuzzy or 'ssr'..."
          (input)="query.set($any($event.target).value)"
          style="flex: 1; min-width: 200px; height: 34px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1);"
        />
        <select aria-label="Match mode"
          [value]="mode()"
          (change)="mode.set($any($event.target).value)"
          style="height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1); font-family: var(--n-font-mono); font-size: 12px;"
        >
          <option value="fuzzy">fuzzy (typo-tolerant)</option>
          <option value="contains">contains</option>
          <option value="startsWith">startsWith</option>
          <option value="endsWith">endsWith</option>
          <option value="regex">regex</option>
        </select>
        <span style="align-self: center; font-family: var(--n-font-mono); font-size: 11px; color: var(--n-color-primary-bright);">
          {{ results().length }} / {{ catalog().length }} matched
        </span>
      </div>
      <div style="padding: 10px 14px; display: grid; gap: 6px;">
        @for (item of results(); track item.id) {
          <div style="display: flex; justify-content: space-between; padding: 8px 10px; border-radius: 8px; background: var(--n-surface-1); font-size: 13px;">
            <strong style="color: var(--n-text-1);">{{ item.name }}</strong>
            <span style="font-family: var(--n-font-mono); font-size: 11.5px; color: var(--n-text-3);">{{ item.pkg }}</span>
          </div>
        } @empty {
          <div style="padding: 18px; text-align: center; color: var(--n-text-4); font-size: 12.5px;">No matching records</div>
        }
      </div>
    </div>
  `,
})
class NFilterServiceDemoComponent {
  private readonly filterService = inject(NFilterService);
  readonly query = signal('gemni');
  readonly mode = signal<NFilterMatchModeName>(NFilterMatchMode.FUZZY);
  readonly catalog = signal([
    { id: 1, name: 'Gemini 2.5 Pro Runtime', pkg: '@neuralangular/angular-ssr' },
    { id: 2, name: 'Gemini Flash Edge Stream', pkg: '@neuralangular/angular-adapters' },
    { id: 3, name: 'Canary Secret Boundary Guard', pkg: '@neuralangular/angular-ssr' },
    { id: 4, name: 'Virtual Scroller O(1) Engine', pkg: '@neuralangular/angular-ui' },
  ]);

  readonly results = createFilteredSignal(this.catalog, this.query, {
    fields: ['name', 'pkg'],
    matchMode: this.mode,
    service: this.filterService,
  });
}

const meta: Meta<NFilterServiceDemoComponent> = {
  title: 'Utilities/FilterService',
  component: NFilterServiceDemoComponent,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NFilterServiceDemoComponent],
    }),
  ],
};

export default meta;
type Story = StoryObj<NFilterServiceDemoComponent>;

export const Interactive: Story = {};
