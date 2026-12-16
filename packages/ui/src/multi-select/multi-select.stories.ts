import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NMultiSelect } from './multi-select.component.js';

const REGIONS = ['Frankfurt', 'Tokyo', 'Virginia', 'São Paulo', 'Sydney'];
const MODELS = [
  { id: 1, name: 'Real-ESRGAN' },
  { id: 2, name: 'SwinIR' },
  { id: 3, name: 'GFPGAN' },
];

const meta: Meta<NMultiSelect> = {
  title: 'Forms/MultiSelect',
  tags: ['!autodocs'],
  component: NMultiSelect,
  decorators: [moduleMetadata({ imports: [NMultiSelect] })],
  args: { label: 'Regions', options: REGIONS },
};

export default meta;
type Story = StoryObj<NMultiSelect>;

export const Basic: Story = {
  render: () => ({
    props: { options: REGIONS, value: ['Frankfurt', 'Tokyo'] },
    template: `
      <div style="width:360px;min-height:260px">
        <n-multi-select label="Regions" placeholder="Add region" [options]="options" [(value)]="value" />
      </div>
    `,
  }),
};

export const ObjectOptions: Story = {
  render: () => ({
    props: { options: MODELS, value: [MODELS[0]] },
    template: `
      <div style="width:360px;min-height:260px">
        <n-multi-select label="Models" field="name" placeholder="Add model" [options]="options" [(value)]="value" />
      </div>
    `,
  }),
};

export const Playground: Story = {};
