import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NButton } from '../button/button.component.js';
import { NClassNamesDirective } from './class-names.directive.js';

@Component({
  selector: 'n-class-names-demo',
  standalone: true,
  imports: [NClassNamesDirective, NButton],
  template: `
    <div style="display:grid;gap:12px;width:min(460px,90vw)">
      <div style="display:flex;gap:8px">
        <n-button variant="primary" size="sm" (click)="highlighted.set(!highlighted())">
          Toggle highlight ({{ highlighted() ? 'ON' : 'OFF' }})
        </n-button>
      </div>
      <div
        [nClassNames]="['n-transition-base', { 'n-neon-chip--blue': highlighted() }]"
        style="padding:18px;border:1px solid var(--n-border-1);border-radius:14px;background:var(--n-surface-2)"
      >
        <strong style="font-size:13.5px">[nClassNames] Conditional Resolution</strong>
        <p style="margin:6px 0 0;font-size:12.5px;color:var(--n-text-2)">
          Accepts strings, arrays, and condition maps seamlessly via Angular Renderer2.
        </p>
      </div>
    </div>
  `,
})
class ClassNamesDemo {
  readonly highlighted = signal(true);
}

const meta: Meta<NClassNamesDirective> = {
  title: 'Misc/ClassNames',
  component: NClassNamesDirective,
  decorators: [moduleMetadata({ imports: [NClassNamesDirective, NButton, ClassNamesDemo] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NClassNamesDirective>;

export const Basic: Story = {
  render: () => ({ template: `<n-class-names-demo />` }),
};
