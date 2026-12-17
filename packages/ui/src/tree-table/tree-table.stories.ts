import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NTreeTable } from './tree-table.component.js';
import type { NTreeTableColumn, NTreeTableNode } from './tree-table.types.js';

const COLUMNS: NTreeTableColumn[] = [
  { field: 'name', header: 'Module / Artifact', sortable: true },
  {
    field: 'size',
    header: 'Bundle Size',
    sortable: true,
    align: 'end',
    width: '130px',
  },
  { field: 'runtime', header: 'Runtime', sortable: true, width: '140px' },
  { field: 'status', header: 'SSR Audit', width: '120px' },
];

const TREE_DATA: NTreeTableNode[] = [
  {
    key: 'packages',
    icon: 'folder',
    expanded: true,
    data: {
      name: 'packages/',
      size: '186 kB',
      runtime: 'Workspace',
      status: 'Verified',
    },
    children: [
      {
        key: 'packages/ui',
        icon: 'box',
        expanded: true,
        data: {
          name: '@neuralangular/angular-ui',
          size: '94 kB',
          runtime: 'Browser + SSR',
          status: '100% Safe',
        },
        children: [
          {
            key: 'ui/forms',
            icon: 'code',
            data: {
              name: 'forms (28 controls)',
              size: '38 kB',
              runtime: 'CVA + Signal',
              status: 'Pass',
            },
          },
          {
            key: 'ui/data',
            icon: 'cpu',
            data: {
              name: 'data (10 primitives)',
              size: '31 kB',
              runtime: 'O(1) Virtual',
              status: 'Pass',
            },
          },
        ],
      },
      {
        key: 'packages/ssr',
        icon: 'shield',
        data: {
          name: '@neuralangular/angular-ssr',
          size: '54 kB',
          runtime: 'Node 22 / Edge',
          status: 'T1–T14 Pass',
        },
      },
      {
        key: 'packages/adapters',
        icon: 'zap',
        data: {
          name: '@neuralangular/angular-adapters',
          size: '38 kB',
          runtime: 'Vercel v3',
          status: 'Pass',
        },
      },
    ],
  },
];

const meta: Meta<NTreeTable> = {
  title: 'Data/TreeTable',
  component: NTreeTable,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NTreeTable],
    }),
  ],
  args: {
    title: 'Workspace Bundle & SSR Audit',
    columns: COLUMNS,
    value: TREE_DATA,
    selectionMode: 'multiple',
    filter: true,
    showControls: true,
    stickyHeader: true,
  },
};

export default meta;
type Story = StoryObj<NTreeTable>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      selected: ['packages/ui', 'packages/ssr'],
    },
    template: `
      <div style="width: 720px; max-width: 100%;">
        <n-tree-table
          [title]="title"
          [columns]="columns"
          [value]="value"
          [selectionMode]="selectionMode"
          [filter]="filter"
          [showControls]="showControls"
          [stickyHeader]="stickyHeader"
          [(selection)]="selected"
        />
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
