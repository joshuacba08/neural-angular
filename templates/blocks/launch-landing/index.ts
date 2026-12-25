import { Component, input, output } from '@angular/core';
import {
  NButton,
  NCard,
  NIcon,
  NInput,
  NMessage,
  type NIconName,
} from '@neuralangular/angular-ui';
import {
  LaunchLandingController,
  type LandingFaq,
} from './launch-landing.controller';
export * from './launch-landing.controller';

@Component({
  selector: 'n-launch-landing',
  imports: [NButton, NCard, NIcon, NInput, NMessage],
  styleUrl: '../shared/workspace.css',
  styles: `
    .banner {
      position: relative;
      border-radius: 18px;
      overflow: hidden;
      padding: clamp(28px, 5cqi, 44px) clamp(18px, 4cqi, 36px);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      border: 1px solid rgba(143, 123, 255, 0.28);
      background: #090b14;
      color: #f4f5fb;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.14),
        0 16px 36px -18px rgba(9, 11, 20, 0.45);
    }
    .banner-art {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.52;
      filter: saturate(1.2) contrast(1.06);
      pointer-events: none;
    }
    .banner::after {
      content: '';
      position: absolute;
      inset: 0;
      background:
        radial-gradient(ellipse at 50% 0%, rgba(123, 92, 246, 0.34), transparent 62%),
        linear-gradient(to bottom, rgba(9, 11, 20, 0.42), rgba(9, 11, 20, 0.86));
      pointer-events: none;
    }
    .banner-inner {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      width: 100%;
    }
    .beta-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 13px;
      border-radius: 99px;
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.03em;
      color: #e8e9ff;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(8px);
    }
    .banner h1 {
      max-width: 600px;
      font-size: clamp(26px, 4.6cqi, 40px);
      font-weight: 800;
      letter-spacing: -0.045em;
      line-height: 1.08;
      color: #ffffff;
    }
    .banner p {
      max-width: 500px;
      font-size: 14.5px;
      color: rgba(235, 238, 252, 0.78);
    }
    .waitlist {
      display: flex;
      gap: 8px;
      width: min(100%, 440px);
      align-items: center;
      padding: 6px;
      border-radius: 14px;
      background: rgba(12, 14, 26, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.16);
      backdrop-filter: blur(10px);
      margin-top: 4px;
    }
    .waitlist n-input {
      flex: 1;
      margin-bottom: 0;
    }
    .proof-strip {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      flex-wrap: wrap;
      margin-top: 6px;
      font-size: 12px;
      color: rgba(235, 238, 252, 0.65);
    }
    .proof-strip span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .pillars {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
      margin: 22px 0 26px;
    }
    .pillar {
      padding: 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), border-color 0.2s ease;
    }
    .pillar:hover {
      transform: translateY(-2px);
      border-color: color-mix(in srgb, var(--n-color-primary) 55%, var(--n-border-1));
    }
    .pillar-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pillar-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      color: var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 13%, transparent);
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 30%, transparent);
    }
    .pillar-num {
      font-family: monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--n-text-2);
      opacity: 0.7;
    }
    .faq-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .faq-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 4px;
    }
    .faq-item {
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
      padding: 13px 16px;
      transition: border-color 0.16s ease, background 0.16s ease;
    }
    .faq-item.is-open {
      border-color: color-mix(in srgb, var(--n-color-primary) 45%, var(--n-border-1));
      background: color-mix(in srgb, var(--n-color-primary) 5%, transparent);
    }
    .faq-btn {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: transparent;
      border: 0;
      padding: 0;
      font: inherit;
      font-weight: 620;
      font-size: 14px;
      color: var(--n-text-1);
      cursor: pointer;
      text-align: left;
    }
    .faq-chevron {
      color: var(--n-text-2);
      transition: transform 0.2s ease, color 0.2s ease;
    }
    .faq-item.is-open .faq-chevron {
      transform: rotate(180deg);
      color: var(--n-color-primary);
    }
    .faq-ans {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid color-mix(in srgb, var(--n-border-1) 70%, transparent);
    }
    .err {
      color: #fca5a5;
      font-size: 12px;
      font-weight: 500;
    }
  `,
  templateUrl: './launch-landing.html',
})
export class LaunchLanding {
  readonly badge = input('Now in public beta · Angular 22');
  readonly heroImage = input('images/orbital-earth-network.jpg');
  readonly headline = input('The Angular ecosystem built for shipping fast');
  readonly subtitle = input(
    'Join engineering teams using Neural Angular for SSR-ready apps, design tokens and portable blocks.',
  );
  readonly faqs = input.required<readonly LandingFaq[]>();
  readonly joined = output<string>();

  readonly controller = new LaunchLandingController();

  readonly pillars: readonly {
    num: string;
    icon: NIconName;
    title: string;
    description: string;
  }[] = [
    {
      num: '01',
      icon: 'zap',
      title: 'Angular-native',
      description: 'Standalone components, fine-grained Signals and zero framework lock-in.',
    },
    {
      num: '02',
      icon: 'shield',
      title: 'SSR by default',
      description: 'Prerender and hydrate cleanly without browser-global traps.',
    },
    {
      num: '03',
      icon: 'code',
      title: 'Own the source',
      description: 'Download portable TypeScript & CSS archives directly into your repo.',
    },
  ];

  submit() {
    const email = this.controller.joinWaitlist();
    if (email) this.joined.emit(email);
  }
}
