import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NTreeSelect } from './tree-select.component.js';
import type { NTreeSelectNode } from './tree-select.types.js';

const WORKSPACE_TREE: NTreeSelectNode[] = [
  {
    key: 'packages',
    label: 'packages',
    icon: 'folder',
    expanded: true,
    children: [
      { key: 'packages/ui', label: '@neuralangular/angular-ui', icon: 'box' },
      { key: 'packages/ssr', label: '@neuralangular/angular-ssr', icon: 'cpu' },
      { key: 'packages/adapters', label: '@neuralangular/angular-adapters', icon: 'shield' },
    ],
  },
  {
    key: 'apps',
    label: 'apps',
    icon: 'folder',
    expanded: true,
    children: [
      { key: 'apps/site', label: 'docs-site (Astro)', icon: 'file-text' },
      { key: 'apps/playground', label: 'playground (Angular 22)', icon: 'code' },
    ],
  },
];

const meta: Meta<NTreeSelect> = {
  title: 'Forms/TreeSelect',
  component: NTreeSelect,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NTreeSelect],
    }),
  ],
  args: {
    label: 'Workspace Targets',
    placeholder: 'Choose package or app',
    options: WORKSPACE_TREE,
    selectionMode: 'multiple',
    display: 'chip',
    filter: true,
    clearable: true,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NTreeSelect>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      selected: ['packages/ui', 'packages/ssr'],
    },
    template: `
      <div style="width: 380px; min-height: 310px;">
        <n-tree-select
          [label]="label"
          [placeholder]="placeholder"
          [options]="options"
          [selectionMode]="selectionMode"
          [display]="display"
          [filter]="filter"
          [clearable]="clearable"
          [disabled]="disabled"
          [(value)]="selected"
        />
      </div>
    `,
  }),
};

export const PreviewOpen: Story = {
  render: () => ({
    props: {
      options: WORKSPACE_TREE,
      selected: ['packages/ui', 'packages/ssr'],
    },
    template: `
      <div style="width: 380px; min-height: 350px; padding-top: 6px;">
        <n-tree-select
          label="Workspace Targets"
          [options]="options"
          selectionMode="multiple"
          display="chip"
          [filter]="true"
          [defaultOpen]="true"
          [(value)]="selected"
        />
      </div>
    `,
  }),
};

export const SingleSelection: Story = {
  render: () => ({
    props: {
      options: WORKSPACE_TREE,
      selected: 'apps/site',
    },
    template: `
      <div style="width: 360px; min-height: 290px;">
        <n-tree-select
          label="Primary Build Target"
          [options]="options"
          selectionMode="single"
          [filter]="true"
          [(value)]="selected"
        />
      </div>
    `,
  }),
};
