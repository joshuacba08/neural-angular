import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NButtonGroup } from './button-group.component.js';
import { NExpressiveMorphDirective } from './expressive-morph.directive.js';
import { NEURAL_EXPRESSIVE_SHAPE_LIST } from './expressive-shapes.js';
import { NFabMenu, type NFabMenuItem } from './fab-menu.component.js';
import { NFloatingToolbar } from './floating-toolbar.component.js';
import { NEURAL_MOTION_SCHEMES } from './motion-scheme.js';
import { NMotionScopeDirective } from './motion-scope.directive.js';
import { NMorphLoader } from './morph-loader.component.js';
import { NShape } from './shape.component.js';
import { NWavyProgress } from './wavy-progress.component.js';

const meta: Meta<NShape> = {
  title: 'Components/Expressive',
  component: NShape,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NButton,
        NButtonGroup,
        NExpressiveMorphDirective,
        NFabMenu,
        NFloatingToolbar,
        NIcon,
        NMotionScopeDirective,
        NMorphLoader,
        NShape,
        NWavyProgress,
      ],
    }),
  ],
};

export default meta;
type Story = StoryObj<NShape>;

export const Playground: Story = {
  argTypes: {
    shape: {
      control: 'select',
      options: NEURAL_EXPRESSIVE_SHAPE_LIST.map(({ name }) => name),
    },
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
    customSize: { control: 'number' },
    tone: {
      control: 'select',
      options: ['gemini', 'primary', 'secondary', 'tertiary', 'surface'],
    },
    interactive: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: { shape: 'clover', size: 'xl', tone: 'gemini', interactive: true },
  render: (args) => ({
    props: args,
    template: `
      <n-shape
        [shape]="shape"
        [size]="size"
        [customSize]="customSize"
        [tone]="tone"
        [interactive]="interactive"
        [label]="label"
      >AI</n-shape>
    `,
  }),
};

export const ShapesGallery: Story = {
  render: () => ({
    props: { shapes: NEURAL_EXPRESSIVE_SHAPE_LIST },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;padding:12px;">
        @for (item of shapes; track item.name) {
          <div style="display:grid;justify-items:center;gap:8px;">
            <n-shape [shape]="item.name" size="lg" interactive />
            <code style="font-size:12px;color:var(--n-text-2);">{{ item.name }}</code>
          </div>
        }
      </div>
    `,
  }),
};

export const ShapeContent: Story = {
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;padding:12px;">
        <n-shape shape="cookie" size="sm" tone="surface">JO</n-shape>
        <n-shape shape="cookie" size="md" tone="surface">JO</n-shape>
        <n-shape shape="cookie" size="lg" tone="surface">JO</n-shape>
        <n-shape shape="clover" size="xl" label="Neural assistant">
          <n-icon name="sparkles" size="lg" />
        </n-shape>
      </div>
    `,
  }),
};

export const MorphLoaders: Story = {
  render: () => ({
    template: `
      <div style="display:flex;gap:20px;align-items:center;padding:12px;">
        <n-morph-loader size="sm" label="Loading messages" />
        <n-morph-loader size="md" />
        <n-morph-loader size="lg" />
        <n-morph-loader size="lg" [contained]="false" />
        <n-morph-loader [contained]="false" style="--n-morph-loader-fill: var(--n-text-1)" />
      </div>
    `,
  }),
};

export const WavyProgress: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:22px;width:min(420px,80vw);padding:12px;">
        <n-wavy-progress label="Generating answer" [value]="72" showValue />
        <n-wavy-progress label="Uploading files" [value]="3" [max]="8" tone="success" size="sm" showValue />
        <n-wavy-progress ariaLabel="Loading" indeterminate tone="primary" size="lg" />
      </div>
    `,
  }),
};

export const WavyProgressValues: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:18px;width:min(420px,80vw);padding:12px;">
        @for (value of [0, 10, 50, 90, 100]; track value) {
          <n-wavy-progress [ariaLabel]="'Example with ' + value + '%'" [value]="value" />
        }
      </div>
    `,
  }),
};

export const ConnectedButtonGroup: Story = {
  render: () => {
    const view = signal('Week');
    return {
      props: { view, views: ['Day', 'Week', 'Month'] },
      template: `
        <div style="padding:12px;">
          <n-button-group ariaLabel="Calendar view">
            @for (item of views; track item) {
              <n-button variant="secondary" [selected]="view() === item" (click)="view.set(item)">
                {{ item }}
              </n-button>
            }
          </n-button-group>
        </div>
      `,
    };
  },
};

export const ButtonGroupLayouts: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:22px;justify-items:start;width:min(420px,80vw);padding:12px;">
        <n-button-group ariaLabel="Document actions" fullWidth style="width:100%">
          <n-button variant="tonal">Copy</n-button>
          <n-button variant="tonal">Share</n-button>
          <n-button variant="tonal">Export</n-button>
        </n-button-group>
        <n-button-group ariaLabel="Zoom" orientation="vertical">
          <n-button variant="secondary">Zoom in</n-button>
          <n-button variant="secondary">Zoom out</n-button>
          <n-button variant="secondary">Fit</n-button>
        </n-button-group>
        <n-button-group ariaLabel="Answer" variant="standard">
          <n-button>Accept</n-button>
          <n-button variant="ghost">Edit</n-button>
        </n-button-group>
      </div>
    `,
  }),
};

export const FloatingToolbar: Story = {
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:28px;align-items:center;padding:12px;">
        <n-floating-toolbar tone="vibrant" ariaLabel="Image actions">
          <n-button variant="ghost" iconOnly expressive ariaLabel="Enhance">
            <n-icon name="sparkles" size="sm" />
          </n-button>
          <n-button variant="ghost" iconOnly expressive ariaLabel="Colors">
            <n-icon name="palette" size="sm" />
          </n-button>
          <n-button expressive>Publish</n-button>
        </n-floating-toolbar>
        <n-floating-toolbar orientation="vertical" ariaLabel="Drawing tools">
          <n-button variant="ghost" iconOnly expressive ariaLabel="Add image">
            <n-icon name="image" size="sm" />
          </n-button>
          <n-button variant="ghost" iconOnly expressive ariaLabel="Colors">
            <n-icon name="palette" size="sm" />
          </n-button>
          <n-button variant="ghost" iconOnly expressive ariaLabel="Delete">
            <n-icon name="trash-2" size="sm" />
          </n-button>
        </n-floating-toolbar>
      </div>
    `,
  }),
};

export const ExpressiveMorph: Story = {
  render: () => {
    const pinned = signal(true);
    return {
      props: { pinned },
      template: `
        <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:12px;">
          <n-button expressive>Press and hold</n-button>
          <n-button variant="tonal" expressive [selected]="pinned()" (click)="pinned.set(!pinned())">
            Pin
          </n-button>
          <button
            type="button"
            nExpressiveMorph
            [nExpressiveSelected]="pinned()"
            (click)="pinned.set(!pinned())"
            style="height:40px;padding:0 20px;border:1px solid var(--n-border-2);background:var(--n-surface-3);color:var(--n-text-1);font:inherit;cursor:pointer;"
          >
            Your own button
          </button>
        </div>
      `,
    };
  },
};

export const FabMenuMotionSchemes: Story = {
  render: () => {
    const items: NFabMenuItem[] = [
      { id: 'doc', label: 'Document', icon: 'file-text' },
      { id: 'msg', label: 'Message', icon: 'message-square' },
      { id: 'folder', label: 'Folder', icon: 'folder' },
    ];
    return {
      props: {
        items,
        extraStiff: NEURAL_MOTION_SCHEMES.extraStiff,
        lowStiffness: NEURAL_MOTION_SCHEMES.lowStiffness,
      },
      template: `
        <div style="display:flex;flex-wrap:wrap;gap:48px;align-items:flex-end;min-height:240px;padding:24px;">
          <div [nMotionScope]="extraStiff" style="display:grid;gap:12px;justify-items:end;">
            <n-fab-menu [items]="items" [open]="true" ariaLabel="Extra-stiff FAB menu" />
            <code style="font-size:12px;color:var(--n-text-2);">extraStiff</code>
          </div>
          <div [nMotionScope]="lowStiffness" style="display:grid;gap:12px;justify-items:end;">
            <n-fab-menu [items]="items" [open]="true" tone="vibrant" ariaLabel="Low-stiffness FAB menu" />
            <code style="font-size:12px;color:var(--n-text-2);">lowStiffness</code>
          </div>
        </div>
      `,
    };
  },
};
