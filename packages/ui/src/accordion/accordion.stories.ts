import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NAccordion } from './accordion.component.js';
import { NAccordionTab } from './accordion-tab.component.js';

const meta: Meta<NAccordion> = {
  title: 'Components/Accordion',
  component: NAccordion,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NAccordionTab],
    }),
  ],
};

export default meta;
type Story = StoryObj<NAccordion>;

export const Default: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="width:min(540px,90vw)">
        <n-accordion [multiple]="multiple">
          <n-accordion-tab header="SSR Routing & Edge Cache" icon="sparkles" [selected]="true">
            <p style="margin:0;color:var(--n-text-2);line-height:1.6">
              Define per-route render modes, stale-while-revalidate policies, and localized Vary headers.
            </p>
          </n-accordion-tab>
          <n-accordion-tab header="Canary Security Verification" icon="shield">
            <p style="margin:0;color:var(--n-text-2);line-height:1.6">
              Boots your compiled bundle with synthetic canary secrets to verify zero leaks across T1–T14.
            </p>
          </n-accordion-tab>
          <n-accordion-tab header="Vercel Build Output v3" icon="cpu">
            <p style="margin:0;color:var(--n-text-2);line-height:1.6">
              Emits .vercel/output with Node.js 22/24/26 functions and static asset compression.
            </p>
          </n-accordion-tab>
        </n-accordion>
      </div>
    `,
  }),
  args: {
    multiple: false,
  },
};

export const Multiple: Story = {
  render: () => ({
    template: `
      <div style="width:min(540px,90vw)">
        <n-accordion [multiple]="true">
          <n-accordion-tab header="Region: US East (iad1)" icon="activity" [selected]="true">
            <p style="margin:0;color:var(--n-text-2)">TTFB p95: 38ms · Cache hit ratio: 98.6%</p>
          </n-accordion-tab>
          <n-accordion-tab header="Region: EU Central (fra1)" icon="activity" [selected]="true">
            <p style="margin:0;color:var(--n-text-2)">TTFB p95: 44ms · Cache hit ratio: 97.9%</p>
          </n-accordion-tab>
        </n-accordion>
      </div>
    `,
  }),
};
