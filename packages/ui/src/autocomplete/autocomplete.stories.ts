import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NAutoComplete } from './autocomplete.component.js';

const MODELS = [
  'Gemini 2.5 Pro',
  'Gemini 2.5 Flash',
  'Gemini 2.0 Flash-Lite',
  'Neural Embeddings v4',
  'Neural Reranker XL',
  'Neural Vision Preview',
];

const meta: Meta<NAutoComplete> = {
  title: 'Forms/AutoComplete',
  component: NAutoComplete,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NAutoComplete],
    }),
  ],
  args: {
    label: 'Model endpoint',
    placeholder: 'Search models (e.g. Gemini)...',
    suggestions: MODELS,
  },
};

export default meta;
type Story = StoryObj<NAutoComplete>;

export const Playground: Story = {
  render: (args) => ({
    props: {
      ...args,
      filtered: [...MODELS],
      selected: '',
      onComplete(query: string) {
        const q = query.trim().toLowerCase();
        (this as { filtered: string[] }).filtered = q
          ? MODELS.filter((m) => m.toLowerCase().includes(q))
          : [...MODELS];
      },
      onSelect(val: string) {
        (this as { selected: string }).selected = val;
      },
    },
    template: `
      <div style="width: 340px; min-height: 260px;">
        <n-autocomplete
          [label]="label"
          [placeholder]="placeholder"
          [suggestions]="filtered"
          (completeMethod)="onComplete($event)"
          (select)="onSelect($event)"
        />
        @if (selected) {
          <p style="margin-top: 10px; font-size: 12px; color: var(--n-text-3);">
            Selected: <strong style="color: var(--n-text-1);">{{ selected }}</strong>
          </p>
        }
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: () => ({
    props: {
      filtered: [...MODELS],
      onComplete(query: string) {
        const q = query.trim().toLowerCase();
        (this as { filtered: string[] }).filtered = q
          ? MODELS.filter((m) => m.toLowerCase().includes(q))
          : [...MODELS];
      },
    },
    template: `
      <div style="width: 340px;">
        <n-autocomplete
          label="AI Runtime"
          placeholder="Type 'Gemini' or 'Neural'..."
          [suggestions]="filtered"
          (completeMethod)="onComplete($event)"
        />
      </div>
    `,
  }),
};

export const ObjectField: Story = {
  render: () => ({
    props: {
      all: [
        { code: 'us-east-1', name: 'US East (N. Virginia)' },
        { code: 'eu-west-1', name: 'EU West (Ireland)' },
        { code: 'ap-northeast-1', name: 'Asia Pacific (Tokyo)' },
      ],
      filtered: [
        { code: 'us-east-1', name: 'US East (N. Virginia)' },
        { code: 'eu-west-1', name: 'EU West (Ireland)' },
        { code: 'ap-northeast-1', name: 'Asia Pacific (Tokyo)' },
      ],
      onComplete(query: string) {
        const self = this as { all: { code: string; name: string }[]; filtered: { code: string; name: string }[] };
        const q = query.trim().toLowerCase();
        self.filtered = q
          ? self.all.filter((r) => r.name.toLowerCase().includes(q))
          : [...self.all];
      },
    },
    template: `
      <div style="width: 340px;">
        <n-autocomplete
          label="Edge Region"
          field="name"
          placeholder="Search region..."
          [suggestions]="filtered"
          (completeMethod)="onComplete($event)"
        />
      </div>
    `,
  }),
};

export const InScrollContainer: Story = {
  render: () => ({
    props: { models: MODELS },
    template: `
      <div style="width: 340px; height: 130px; overflow: auto; padding: 16px; box-sizing: border-box; border: 1px solid var(--n-border-1); border-radius: var(--n-radius-md);">
        <n-autocomplete label="Model endpoint" [suggestions]="models" />
        <p style="margin: 24px 0 0; height: 160px; font-size: 13px; color: var(--n-text-2);">
          Scroll this box: the panel is not part of it.
        </p>
      </div>
    `,
  }),
};
