import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NInput } from '../input/input.component.js';
import { NSelect } from '../select/select.component.js';
import { NInputGroupAddon } from './input-group-addon.component.js';
import { NInputGroup } from './input-group.component.js';

const meta: Meta<NInputGroup> = {
  title: 'Forms/InputGroup',
  component: NInputGroup,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NInputGroup, NInputGroupAddon, NInput, NSelect, NButton, NIcon],
    }),
  ],
};

export default meta;
type Story = StoryObj<NInputGroup>;

export const Playground: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 14px; width: 420px;">
        <n-input-group>
          <n-input-group-addon>https://</n-input-group-addon>
          <n-input ariaLabel="Subdomain" placeholder="edge.neuralangular" />
          <n-input-group-addon>.app</n-input-group-addon>
        </n-input-group>

        <n-input-group>
          <n-input-group-addon>
            <n-icon name="at-sign" size="sm" aria-hidden="true" />
          </n-input-group-addon>
          <n-input ariaLabel="Workspace handle" value="neural-ops" />
          <n-button variant="primary">Verify</n-button>
        </n-input-group>
      </div>
    `,
  }),
};

export const WithSelect: Story = {
  render: () => ({
    props: {
      units: [
        { label: 'GB', value: 'gb' },
        { label: 'TB', value: 'tb' },
      ],
    },
    template: `
      <n-input-group style="width: 340px;">
        <n-input-group-addon>Storage</n-input-group-addon>
        <n-input ariaLabel="Storage limit" value="250" inputmode="numeric" />
        <n-select ariaLabel="Unit" value="gb" [options]="units" />
      </n-input-group>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
