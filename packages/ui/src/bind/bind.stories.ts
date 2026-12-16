import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NBindDirective } from './bind.directive.js';

const meta: Meta<NBindDirective> = {
  title: 'Misc/Bind',
  component: NBindDirective,
  decorators: [moduleMetadata({ imports: [NBindDirective] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NBindDirective>;

export const Basic: Story = {
  render: () => ({
    props: {
      attrs: {
        role: 'region',
        'aria-label': 'Bound Neural Card',
        'data-env': 'production',
        class: 'n-hover-lift',
        style: { borderColor: 'var(--n-color-primary-bright)' },
      },
    },
    template: `
      <div [nBind]="attrs" style="width:min(440px,90vw);padding:18px;border:1px solid var(--n-border-1);border-radius:14px;background:var(--n-surface-2)">
        <strong style="font-size:13.5px">Dynamic [nBind] Directive</strong>
        <p style="margin:6px 0 0;font-size:12.5px;color:var(--n-text-2)">
          Binds ARIA attributes, data-* metadata, classes, and inline styles cleanly through Angular Renderer2.
        </p>
      </div>
    `,
  }),
};
