import { Component, computed, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NBindDirective, type NBindValue } from './bind.directive.js';

@Component({
  selector: 'n-bind-listener-demo',
  standalone: true,
  imports: [NBindDirective],
  template: `
    <button
      type="button"
      style="padding:12px 18px;border:1px solid var(--n-border-2);border-radius:12px;background:var(--n-surface-2);color:var(--n-text-1);font:inherit;cursor:pointer"
      [nBind]="attrs()"
    >
      {{ pinned() ? 'Pinned' : 'Pin this card' }}
    </button>
  `,
})
class BindListenerDemo {
  readonly pinned = signal(false);
  private readonly toggle = () => this.pinned.update((pinned) => !pinned);
  readonly attrs = computed<NBindValue>(() => ({
    'aria-pressed': this.pinned(),
    style: { borderColor: this.pinned() ? 'var(--n-color-primary-bright)' : null },
    onClick: this.toggle,
  }));
}

const meta: Meta<NBindDirective> = {
  title: 'Misc/Bind',
  component: NBindDirective,
  decorators: [moduleMetadata({ imports: [NBindDirective, BindListenerDemo] })],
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
        <strong style="font-size:13.5px">Attributes from an object</strong>
        <p style="margin:6px 0 0;font-size:12.5px;color:var(--n-text-2)">
          The object sets the role, the name, a data attribute, a class and the border color of this card.
        </p>
      </div>
    `,
  }),
};

export const Listeners: Story = {
  render: () => ({ template: `<n-bind-listener-demo />` }),
};
