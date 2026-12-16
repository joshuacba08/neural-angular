import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NButton } from '../button/button.component.js';
import { NInput } from '../input/input.component.js';
import { NFocusTrapDirective } from './focus-trap.directive.js';

const meta: Meta<NFocusTrapDirective> = {
  title: 'Misc/Focus Trap',
  component: NFocusTrapDirective,
  decorators: [moduleMetadata({ imports: [NFocusTrapDirective, NInput, NButton] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NFocusTrapDirective>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div
        [nFocusTrap]="true"
        [nFocusTrapAutoFocus]="false"
        style="width:min(440px,90vw);display:grid;gap:12px;padding:20px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-2)"
      >
        <strong style="font-size:13.5px">CDK Focus Trap Region</strong>
        <n-input label="API Key Alias" placeholder="edge-prod-key" />
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <n-button variant="secondary" size="sm">Cancel</n-button>
          <n-button variant="primary" size="sm">Confirm</n-button>
        </div>
      </div>
    `,
  }),
};
