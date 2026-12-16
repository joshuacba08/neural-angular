import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';

@Component({
  selector: 'n-motion-utilities-demo',
  standalone: true,
  imports: [NButton],
  template: `
    <div style="display:grid;gap:20px;max-width:740px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div style="font-size:13px;color:var(--n-text-2)">
          Click <strong>Replay entrance</strong> to trigger GPU-composited <code>.n-anim-*</code> keyframes.
        </div>
        <n-button variant="primary" size="sm" (click)="replay()">
          Replay entrance
        </n-button>
      </div>

      @for (tick of [cycle()]; track tick) {
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">
          <div class="n-anim-fade-in" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-2)">
            <code style="font-size:11.5px;color:var(--n-color-primary-light)">.n-anim-fade-in</code>
            <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Opacity dissolve</p>
          </div>

          <div class="n-anim-scale-in n-delay-50" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-2)">
            <code style="font-size:11.5px;color:var(--n-color-primary-light)">.n-anim-scale-in</code>
            <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Dialog modal pop</p>
          </div>

          <div class="n-anim-slide-up n-delay-100" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-2)">
            <code style="font-size:11.5px;color:var(--n-color-primary-light)">.n-anim-slide-up</code>
            <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Editorial reveal</p>
          </div>

          <div class="n-anim-slide-in-right n-delay-150" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-2)">
            <code style="font-size:11.5px;color:var(--n-color-primary-light)">.n-anim-slide-in-right</code>
            <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Drawer slide</p>
          </div>
        </div>
      }

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:4px">
        <div class="n-hover-lift" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-1);cursor:pointer">
          <code style="font-size:11.5px;color:var(--n-color-secondary-bright)">.n-hover-lift</code>
          <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Hover for -2px elevation lift</p>
        </div>

        <div class="n-hover-scale n-press-scale" style="padding:16px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-1);cursor:pointer">
          <code style="font-size:11.5px;color:var(--n-color-secondary-bright)">.n-hover-scale .n-press-scale</code>
          <p style="margin:6px 0 0;font-size:12px;color:var(--n-text-2)">Hover to expand, press to compress</p>
        </div>
      </div>
    </div>
  `,
})
class MotionUtilitiesDemo {
  readonly cycle = signal(0);

  replay(): void {
    this.cycle.update((v) => v + 1);
  }
}

const meta: Meta = {
  title: 'Foundation/Motion & Utilities',
  decorators: [
    moduleMetadata({
      imports: [NButton, MotionUtilitiesDemo],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj;

export const Showcase: Story = {
  render: () => ({
    template: `<n-motion-utilities-demo />`,
  }),
};
