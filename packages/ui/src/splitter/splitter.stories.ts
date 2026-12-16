import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NSplitter } from './splitter.component.js';

@Component({
  selector: 'n-splitter-nested-demo',
  standalone: true,
  imports: [NSplitter, NBadge],
  template: `
    <div style="width:min(640px,92vw);height:290px">
      <n-splitter layout="horizontal" [(size)]="leftSize">
        <div nSplitterFirst style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-1)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong style="font-size:13px">Routes</strong>
            <n-badge variant="primary" size="sm">{{ leftSize() }}%</n-badge>
          </div>
          <div style="font-family:var(--n-font-mono);font-size:12px;color:var(--n-text-2);display:grid;gap:6px">
            <div>/products/:slug</div>
            <div>/api/chat</div>
            <div>/dashboard/**</div>
          </div>
        </div>

        <div nSplitterSecond style="height:100%">
          <n-splitter layout="vertical" [size]="55" style="border:0;border-radius:0">
            <div nSplitterFirst style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-2)">
              <strong style="font-size:13px">SSR Response Headers</strong>
              <p style="margin:6px 0 0;font-family:var(--n-font-mono);font-size:11.5px;color:var(--n-color-success)">
                Cache-Control: public, s-maxage=300, stale-while-revalidate=60
              </p>
            </div>
            <div nSplitterSecond style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-1)">
              <strong style="font-size:13px">Telemetry Stream</strong>
              <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">
                Drag either handle or focus a separator and press Arrow keys.
              </p>
            </div>
          </n-splitter>
        </div>
      </n-splitter>
    </div>
  `,
})
class SplitterNestedDemo {
  readonly leftSize = signal(38);
}

const meta: Meta<NSplitter> = {
  title: 'Panel/Splitter',
  component: NSplitter,
  decorators: [
    moduleMetadata({
      imports: [NSplitter, NBadge, SplitterNestedDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    layout: { control: 'select', options: ['horizontal', 'vertical'], table: { category: 'Inputs' } },
    size: { control: { type: 'range', min: 15, max: 85, step: 1 }, table: { category: 'Inputs' } },
    minSize: { control: 'number', table: { category: 'Inputs' } },
    maxSize: { control: 'number', table: { category: 'Inputs' } },
    gutterSize: { control: 'number', table: { category: 'Inputs' } },
  },
  args: {
    layout: 'horizontal',
    size: 40,
    minSize: 15,
    maxSize: 85,
    gutterSize: 6,
  },
};

export default meta;
type Story = StoryObj<NSplitter>;

export const Horizontal: Story = {
  render: () => ({
    template: `
      <div style="width:min(620px,92vw);height:240px">
        <n-splitter layout="horizontal" [size]="40">
          <div nSplitterFirst style="padding:18px;height:100%;box-sizing:border-box;background:var(--n-surface-1)">
            <div style="font-size:13px;font-weight:600">Left Pane (40%)</div>
            <p style="margin:6px 0 0;font-size:12.5px;color:var(--n-text-2)">Drag the divider or use ArrowLeft / ArrowRight when focused.</p>
          </div>
          <div nSplitterSecond style="padding:18px;height:100%;box-sizing:border-box;background:var(--n-surface-2)">
            <div style="font-size:13px;font-weight:600">Right Pane (60%)</div>
            <p style="margin:6px 0 0;font-size:12.5px;color:var(--n-text-2)">Pointer-captured resize with zero global document listeners.</p>
          </div>
        </n-splitter>
      </div>
    `,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div style="width:min(560px,92vw);height:260px">
        <n-splitter layout="vertical" [size]="45">
          <div nSplitterFirst style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-1)">
            <strong style="font-size:13px">Top Workspace</strong>
          </div>
          <div nSplitterSecond style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-2)">
            <strong style="font-size:13px">Bottom Output Console</strong>
          </div>
        </n-splitter>
      </div>
    `,
  }),
};

export const Nested: Story = {
  render: () => ({
    template: `<n-splitter-nested-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(580px,92vw);height:230px">
        <n-splitter
          [layout]="layout"
          [(size)]="size"
          [minSize]="minSize"
          [maxSize]="maxSize"
          [gutterSize]="gutterSize"
        >
          <div nSplitterFirst style="padding:16px;height:100%;box-sizing:border-box">Panel 1</div>
          <div nSplitterSecond style="padding:16px;height:100%;box-sizing:border-box;background:var(--n-surface-2)">Panel 2</div>
        </n-splitter>
      </div>
    `,
  }),
};
