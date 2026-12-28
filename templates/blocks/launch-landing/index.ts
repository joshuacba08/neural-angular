import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
} from '@angular/core';
import {
  NButton,
  NCard,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import {
  LaunchLandingController,
  type LandingFaq,
  type LandingPillar,
} from './launch-landing.controller';
export * from './launch-landing.controller';

@Component({
  selector: 'n-launch-landing',
  imports: [NButton, NCard, NIcon, NInput],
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
      align-items: flex-start;
      box-sizing: border-box;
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
      text-align: start;
    }
    .done {
      display: flex;
      align-items: center;
      gap: 8px;
      outline: none;
      overflow-wrap: anywhere;
    }
    .banner .done {
      color: #fff;
    }
    @container (max-width: 480px) {
      .waitlist {
        flex-direction: column;
        align-items: stretch;
      }
    }
    .proof-strip {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      flex-wrap: wrap;
      margin: 6px 0 0;
      padding: 0;
      list-style: none;
      font-size: 12px;
      color: rgba(235, 238, 252, 0.8);
    }
    .proof-strip li {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .pillars {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
      margin: 22px 0 26px;
      padding: 0;
      list-style: none;
    }
    .pillar {
      padding: 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      display: flex;
      flex-direction: column;
      gap: 10px;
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
    .faq-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .faq-item {
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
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
      border-radius: 11px;
      padding: 13px 16px;
      font: inherit;
      font-weight: 620;
      font-size: 14px;
      color: var(--n-text-1);
      cursor: pointer;
      text-align: start;
    }
    .faq-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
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
      padding: 0 16px 14px;
    }
    @media (prefers-reduced-motion: reduce) {
      .faq-chevron {
        transition: none;
      }
    }
  `,
  templateUrl: './launch-landing.html',
})
export class LaunchLanding {
  readonly headline = input.required<string>();
  /** Saves the email in your backend. Reject to show an error. */
  readonly join = input.required<(email: string) => Promise<void>>();
  readonly subtitle = input('');
  readonly badge = input('');
  readonly heroImage = input('');
  readonly actionLabel = input('Join');
  /** Short facts under the form. */
  readonly proofs = input<readonly string[]>([]);
  readonly pillars = input<readonly LandingPillar[]>([]);
  readonly faqs = input<readonly LandingFaq[]>([]);
  readonly joined = output<string>();

  readonly controller = new LaunchLandingController();
  private readonly injector = inject(Injector);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  async submit() {
    const email = await this.controller.join(this.join());
    // The form goes away, so its message gets the focus.
    afterNextRender(
      () =>
        this.host
          .querySelector<HTMLElement>(email ? '.done' : '.waitlist input')
          ?.focus(),
      { injector: this.injector },
    );
    if (email) this.joined.emit(email);
  }
}
