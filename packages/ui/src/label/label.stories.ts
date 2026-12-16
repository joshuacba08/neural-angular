import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NLabel } from './label.component.js';

const meta: Meta<NLabel> = {
  title: 'Forms/Label',
  component: NLabel,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NLabel],
    }),
  ],
  args: {
    forId: 'lbl-demo',
    required: true,
    optional: false,
    disabled: false,
    invalid: false,
    size: 'md',
    hint: 'Used in SSR cache tags and audit logs.',
  },
};

export default meta;
type Story = StoryObj<NLabel>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="display: grid; gap: 8px; width: 320px;">
        <n-label
          [forId]="forId"
          [required]="required"
          [optional]="optional"
          [disabled]="disabled"
          [invalid]="invalid"
          [size]="size"
          [hint]="hint"
        >
          Production Namespace
        </n-label>
        <input
          [id]="forId"
          type="text"
          value="neural-prod-eu"
          [disabled]="disabled"
          style="height: 42px; padding: 0 12px; border-radius: var(--n-radius-md); border: 1px solid var(--n-field-border); background: var(--n-field-bg); color: var(--n-text-1);"
        />
      </div>
    `,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 14px; width: 320px;">
        <n-label forId="a" [required]="true">Required Field</n-label>
        <n-label forId="b" [optional]="true" hint="Can be configured later in settings.">Webhook Secret</n-label>
        <n-label forId="c" [invalid]="true">Invalid Origin Header</n-label>
        <n-label forId="d" [disabled]="true" size="sm">Locked Environment ID</n-label>
      </div>
    `,
  }),
};
