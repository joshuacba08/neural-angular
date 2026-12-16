import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NAvatar } from '../avatar/avatar.component.js';
import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NTag } from '../tag/tag.component.js';
import { NAnimateOnScrollDirective } from './animate-on-scroll.directive.js';

@Component({
  selector: 'n-aos-hero-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NButton, NIcon, NTag],
  template: `
    <div style="width:min(680px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px">
          <n-tag value="Hero Reveal" severity="primary" icon="zap" [rounded]="true" />
          <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-text-3)">
            entered: {{ enteredCount() }} · ratio: {{ lastRatio() }}
          </span>
        </div>
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Top</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(360)">Scroll to Reveal</n-button>
        </div>
      </div>

      <div
        #stage
        class="n-aos-stage"
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:400px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:18px;background:radial-gradient(circle at 50% 0%,rgba(124,92,255,0.12),transparent 58%),#070811;padding:28px 24px 64px;scroll-behavior:smooth"
      >
        <div style="height:350px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center">
          <span style="font-size:15px;font-weight:600;color:var(--n-text-1)">Scroll Down</span>
          <button
            type="button"
            class="n-anim-bounce-y"
            aria-label="Scroll down to hero section"
            (click)="scrollTo(360)"
            style="width:36px;height:36px;border-radius:999px;border:1px solid var(--n-border-2);background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center;cursor:pointer"
          >
            <n-icon name="arrow-down" size="xs" />
          </button>
          <span style="font-size:11.5px;color:var(--n-text-3);font-family:var(--n-font-mono)">
            IntersectionObserver · root: stage · threshold: 0.25
          </span>
        </div>

        <section
          nAnimateOnScroll
          [scrollRoot]="stage"
          enterClass="n-anim-blur-in n-duration-700"
          leaveClass="n-anim-fade-out"
          [threshold]="0.25"
          [once]="false"
          (entered)="enteredCount.set(enteredCount() + 1)"
          (intersectionRatio)="lastRatio.set($event)"
          style="min-height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:16px;padding:28px 20px;border:1px solid var(--n-border-1);border-radius:16px;background:rgba(255,255,255,0.02)"
        >
          <n-tag value="SSR + Edge Telemetry" severity="info" [rounded]="true" />
          <h2 style="margin:0;font-size:30px;line-height:1.15;letter-spacing:-0.025em;color:var(--n-text-1);max-width:460px">
            Deterministic Angular SSR at Edge Scale.
          </h2>
          <p style="margin:0;font-size:13.5px;color:var(--n-text-2);max-width:440px;line-height:1.6">
            Zero layout-thrashing animations composited strictly on GPU transform &amp; opacity layers, hydrated safely after Angular render.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px">
            <n-button variant="primary" size="sm">Start Benchmark</n-button>
            <n-button variant="outline" size="sm">Inspect Specs</n-button>
          </div>
        </section>
      </div>
    </div>
  `,
})
class AosHeroDemo {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly enteredCount = signal(0);
  readonly lastRatio = signal(0);

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

@Component({
  selector: 'n-aos-enter-leave-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NButton, NIcon, NTag],
  template: `
    <div style="width:min(680px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px">
          <n-tag value="Enter & Leave" severity="info" [rounded]="true" />
          <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-text-3)">
            active: {{ activeCards() }}/3 · once: false
          </span>
        </div>
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Top (Leave)</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(420)">Scroll Down (Enter)</n-button>
        </div>
      </div>

      <div
        #stage
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:410px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:18px;background:var(--n-bg-base);padding:24px 22px 64px;scroll-behavior:smooth"
      >
        <div style="height:390px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
          <span style="font-size:14.5px;font-weight:600;color:var(--n-text-1)">Scroll Down</span>
          <button
            type="button"
            class="n-anim-bounce-y"
            aria-label="Scroll to architecture tiers"
            (click)="scrollTo(420)"
            style="width:34px;height:34px;border-radius:999px;border:1px solid var(--n-border-2);background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center;cursor:pointer"
          >
            <n-icon name="arrow-down" size="xs" />
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-slide-right n-duration-700"
            leaveClass="n-anim-fade-out"
            [threshold]="0.2"
            [once]="false"
            (entered)="adjust(1)"
            (left)="adjust(-1)"
            style="padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <span style="width:40px;height:40px;border-radius:999px;background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="user" size="sm" />
            </span>
            <strong style="font-size:16px;color:var(--n-text-1)">Single Edge Node</strong>
            <p style="margin:0;font-size:12.5px;color:var(--n-text-2);line-height:1.55">
              Enters via <code>.n-anim-slide-right</code> and exits cleanly via <code>.n-anim-fade-out</code>.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-slide-left n-duration-700"
            leaveClass="n-anim-fade-out"
            [threshold]="0.2"
            [once]="false"
            (entered)="adjust(1)"
            (left)="adjust(-1)"
            style="padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <span style="width:40px;height:40px;border-radius:999px;background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="users" size="sm" />
            </span>
            <strong style="font-size:16px;color:var(--n-text-1)">Regional Mesh</strong>
            <p style="margin:0;font-size:12.5px;color:var(--n-text-2);line-height:1.55">
              Mirrored lateral vector using <code>.n-anim-slide-left</code> with 700ms deceleration.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-slide-up n-duration-700 n-delay-150"
            leaveClass="n-anim-scale-out"
            [threshold]="0.2"
            [once]="false"
            (entered)="adjust(1)"
            (left)="adjust(-1)"
            style="grid-column:1 / -1;max-width:320px;justify-self:center;width:100%;padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <span style="width:40px;height:40px;border-radius:999px;background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="shield" size="sm" />
            </span>
            <strong style="font-size:16px;color:var(--n-text-1)">Sovereign Enterprise</strong>
            <p style="margin:0;font-size:12.5px;color:var(--n-text-2);line-height:1.55">
              Vertical reveal with 150ms stagger and <code>.n-anim-scale-out</code> exit curve.
            </p>
          </article>
        </div>
      </div>
    </div>
  `,
})
class AosEnterLeaveDemo {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly activeCards = signal(0);

  adjust(delta: number): void {
    this.activeCards.update((n) => Math.max(0, Math.min(3, n + delta)));
  }

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

@Component({
  selector: 'n-aos-avatars-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NAvatar, NButton, NIcon, NTag],
  template: `
    <div style="width:min(680px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <n-tag value="Staggered Zoom & Delays" severity="success" icon="circle-check" [rounded]="true" />
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Top</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(400)">Reveal Team</n-button>
        </div>
      </div>

      <div
        #stage
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:400px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:18px;background:var(--n-bg-base);padding:24px 22px 64px;scroll-behavior:smooth"
      >
        <div style="height:380px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
          <span style="font-size:14.5px;font-weight:600;color:var(--n-text-1)">Scroll for Staggered Zoom-In</span>
          <button
            type="button"
            class="n-anim-bounce-y"
            aria-label="Scroll to researchers"
            (click)="scrollTo(400)"
            style="width:34px;height:34px;border-radius:999px;border:1px solid var(--n-border-2);background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center;cursor:pointer"
          >
            <n-icon name="arrow-down" size="xs" />
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-zoom-in n-duration-700 n-delay-100"
            leaveClass="n-anim-zoom-out"
            [once]="false"
            style="padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <n-avatar initials="EV" variant="primary" size="lg" status="online" />
            <strong style="font-size:15.5px;color:var(--n-text-1)">Dr. Elena Vance</strong>
            <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-color-primary-bright)">
              delay: 100ms · SSR Runtime
            </span>
            <p style="margin:0;font-size:12px;color:var(--n-text-2);line-height:1.5">
              Incremental hydration benchmarks &amp; zero-mismatch DOM reconciliation.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-zoom-in n-duration-700 n-delay-200"
            leaveClass="n-anim-zoom-out"
            [once]="false"
            style="padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <n-avatar initials="KS" variant="secondary" size="lg" status="online" />
            <strong style="font-size:15.5px;color:var(--n-text-1)">Dr. Kenji Sato</strong>
            <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-color-secondary-bright)">
              delay: 200ms · Edge CDN
            </span>
            <p style="margin:0;font-size:12px;color:var(--n-text-2);line-height:1.5">
              Multi-domain cache keys, SWR invalidation &amp; ETag determinism.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-zoom-in n-duration-700 n-delay-300"
            leaveClass="n-anim-zoom-out"
            [once]="false"
            style="grid-column:1 / -1;max-width:320px;justify-self:center;width:100%;padding:22px 18px;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-surface-1);text-align:center;display:grid;justify-items:center;gap:10px"
          >
            <n-avatar initials="AO" variant="success" size="lg" status="online" />
            <strong style="font-size:15.5px;color:var(--n-text-1)">Dr. Amara Okafor</strong>
            <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-color-success)">
              delay: 300ms · Canary T1–T14
            </span>
            <p style="margin:0;font-size:12px;color:var(--n-text-2);line-height:1.5">
              Strict CSP nonces, SSRF egress isolation &amp; canary verification.
            </p>
          </article>
        </div>
      </div>
    </div>
  `,
})
class AosAvatarsDemo {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

@Component({
  selector: 'n-aos-metrics-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NButton, NIcon, NTag],
  template: `
    <div style="width:min(680px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <n-tag value="3D Flip & Gradient Telemetry" severity="primary" icon="activity" [rounded]="true" />
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Top</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(400)">Reveal Metrics</n-button>
        </div>
      </div>

      <div
        #stage
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:400px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:18px;background:var(--n-bg-base);padding:24px 22px 64px;scroll-behavior:smooth"
      >
        <div style="height:380px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
          <span style="font-size:14.5px;font-weight:600;color:var(--n-text-1)">Scroll for 3D Flip-Up Metric Cards</span>
          <button
            type="button"
            class="n-anim-bounce-y"
            aria-label="Scroll to telemetry metrics"
            (click)="scrollTo(400)"
            style="width:34px;height:34px;border-radius:999px;border:1px solid var(--n-border-2);background:#f4f5f8;color:#0b0c12;display:inline-flex;align-items:center;justify-content:center;cursor:pointer"
          >
            <n-icon name="arrow-down" size="xs" />
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-flip-up n-duration-700"
            leaveClass="n-anim-fade-out"
            [once]="false"
            style="padding:24px 20px;border-radius:16px;background:linear-gradient(135deg,#9333ea,#7c3aed);color:#fff;text-align:center;display:grid;justify-items:center;gap:10px;box-shadow:0 14px 30px rgba(124,58,237,0.28)"
          >
            <span style="width:42px;height:42px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="zap" size="sm" />
            </span>
            <strong style="font-size:18px">Bandwidth</strong>
            <span style="font-family:var(--n-font-mono);font-size:22px;font-weight:700">14.2 GB/s</span>
            <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.86);line-height:1.5">
              Sustained Brotli edge throughput across 18 regional PoPs.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-flip-up n-duration-700 n-delay-150"
            leaveClass="n-anim-fade-out"
            [once]="false"
            style="padding:24px 20px;border-radius:16px;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;text-align:center;display:grid;justify-items:center;gap:10px;box-shadow:0 14px 30px rgba(13,148,136,0.26)"
          >
            <span style="width:42px;height:42px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="hard-drive" size="sm" />
            </span>
            <strong style="font-size:18px">Edge Storage</strong>
            <span style="font-family:var(--n-font-mono);font-size:22px;font-weight:700">99.98%</span>
            <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.86);line-height:1.5">
              Cache hit ratio with stale-while-revalidate tag purging.
            </p>
          </article>

          <article
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-zoom-in n-duration-700 n-delay-200"
            leaveClass="n-anim-zoom-out"
            [once]="false"
            style="grid-column:1 / -1;max-width:320px;justify-self:center;width:100%;padding:24px 20px;border-radius:16px;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;text-align:center;display:grid;justify-items:center;gap:10px;box-shadow:0 14px 30px rgba(99,102,241,0.28)"
          >
            <span style="width:42px;height:42px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
              <n-icon name="arrow-up-down" size="sm" />
            </span>
            <strong style="font-size:18px">SSR Requests</strong>
            <span style="font-family:var(--n-font-mono);font-size:22px;font-weight:700">420k / min</span>
            <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.86);line-height:1.5">
              P95 TTFB &lt; 19 ms under strict CSP nonce verification.
            </p>
          </article>
        </div>
      </div>
    </div>
  `,
})
class AosMetricsDemo {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

@Component({
  selector: 'n-aos-physics-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NButton, NTag],
  template: `
    <div style="width:min(680px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <n-tag value="Motion Physics Lab" severity="warn" icon="activity" [rounded]="true" />
          <span style="font-size:11.5px;font-family:var(--n-font-mono);color:var(--n-text-3)">
            last event: {{ lastEvent() }}
          </span>
        </div>
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Reset Scroll</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(380)">Trigger Curves</n-button>
        </div>
      </div>

      <div
        #stage
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:390px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:18px;background:var(--n-bg-base);padding:22px 20px 64px;scroll-behavior:smooth"
      >
        <div style="height:365px;display:grid;place-items:center;text-align:center;color:var(--n-text-3);font-family:var(--n-font-mono);font-size:12px">
          <div>
            <div style="color:var(--n-text-1);font-weight:600;margin-bottom:6px">GPU Compositing Viewport (scroll down)</div>
            <div>Every curve below mutates only transform / opacity (0 reflow · 0 paint)</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
          <div
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-slide-up n-ease-spring n-duration-700"
            leaveClass="n-anim-fade-out"
            [once]="false"
            (entered)="log('slide-up (spring)')"
            style="padding:18px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1)"
          >
            <code style="font-size:11.5px;color:var(--n-color-primary-bright)">.n-anim-slide-up .n-ease-spring</code>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--n-text-2)">Overshoot spring deceleration for primary cards.</p>
          </div>

          <div
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-blur-in n-duration-700 n-delay-100"
            leaveClass="n-anim-fade-out"
            [once]="false"
            (entered)="log('blur-in (700ms)')"
            style="padding:18px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1)"
          >
            <code style="font-size:11.5px;color:var(--n-color-secondary-bright)">.n-anim-blur-in .n-delay-100</code>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--n-text-2)">Optical focus pull from 8px blur to razor-sharp typography.</p>
          </div>

          <div
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-flip-up n-duration-700 n-delay-150"
            leaveClass="n-anim-scale-out"
            [once]="false"
            (entered)="log('flip-up (perspective)')"
            style="padding:18px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1)"
          >
            <code style="font-size:11.5px;color:var(--n-color-success)">.n-anim-flip-up .n-delay-150</code>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--n-text-2)">900px perspective pitch rotation (16deg → 0deg).</p>
          </div>

          <div
            nAnimateOnScroll
            [scrollRoot]="stage"
            enterClass="n-anim-zoom-in n-duration-700 n-delay-200"
            leaveClass="n-anim-zoom-out"
            [once]="false"
            (entered)="log('zoom-in (scale3d)')"
            style="padding:18px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1)"
          >
            <code style="font-size:11.5px;color:var(--n-color-warning)">.n-anim-zoom-in .n-delay-200</code>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--n-text-2)">Symmetric scale3d(0.86 → 1) focal emergence.</p>
          </div>
        </div>
      </div>
    </div>
  `,
})
class AosPhysicsDemo {
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly lastEvent = signal('waiting for intersection…');

  log(name: string): void {
    this.lastEvent.set(`entered ${name}`);
  }

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

@Component({
  selector: 'n-aos-playground-demo',
  standalone: true,
  imports: [NAnimateOnScrollDirective, NButton],
  template: `
    <div style="width:min(620px,92vw);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:12px;font-family:var(--n-font-mono);color:var(--n-text-3)">
          state: {{ state() }}
        </span>
        <div style="display:flex;gap:8px">
          <n-button variant="secondary" size="sm" (click)="scrollTo(0)">Top</n-button>
          <n-button variant="primary" size="sm" (click)="scrollTo(340)">Scroll to Element</n-button>
        </div>
      </div>
      <div
        #stage
        tabindex="0"
        role="region"
        aria-label="Scrollable demo"
        style="box-sizing:border-box;height:340px;overflow-y:auto;border:1px solid var(--n-border-2);border-radius:16px;background:var(--n-bg-base);padding:24px;scroll-behavior:smooth"
      >
        <div style="height:320px;display:grid;place-items:center;color:var(--n-text-3);font-size:12.5px">
          Scroll down inside this box to trigger the live configured directive ↓
        </div>
        <div
          nAnimateOnScroll
          [scrollRoot]="stage"
          [enterClass]="enterClass()"
          [leaveClass]="leaveClass()"
          [threshold]="threshold()"
          [rootMargin]="rootMargin()"
          [once]="once()"
          [initialHidden]="initialHidden()"
          (entered)="state.set('entered viewport')"
          (left)="state.set('left viewport')"
          style="padding:26px;border:1px solid var(--n-color-primary-bright);border-radius:16px;background:color-mix(in srgb,var(--n-color-primary) 12%,var(--n-surface-1));text-align:center"
        >
          <strong style="font-size:16px;color:var(--n-text-1)">Interactive AnimateOnScroll Target</strong>
          <p style="margin:8px 0 0;font-size:12.5px;color:var(--n-text-2)">
            enterClass: <code>{{ enterClass() }}</code> · leaveClass: <code>{{ leaveClass() || 'none' }}</code>
          </p>
        </div>
      </div>
    </div>
  `,
})
class AosPlaygroundDemo {
  readonly enterClass = input<string>('n-anim-zoom-in n-duration-700');
  readonly leaveClass = input<string | undefined>('n-anim-fade-out');
  readonly threshold = input<number>(0.2);
  readonly rootMargin = input<string>('0px 0px -20px 0px');
  readonly once = input<boolean>(false);
  readonly initialHidden = input<boolean>(true);
  readonly state = signal('idle (above fold)');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  scrollTo(top: number): void {
    this.stage()?.nativeElement.scrollTo({ top, behavior: 'smooth' });
  }
}

const meta: Meta<NAnimateOnScrollDirective> = {
  title: 'Misc/Animate On Scroll',
  component: NAnimateOnScrollDirective,
  decorators: [
    moduleMetadata({
      imports: [
        NAnimateOnScrollDirective,
        NAvatar,
        NButton,
        NIcon,
        NTag,
        AosHeroDemo,
        AosEnterLeaveDemo,
        AosAvatarsDemo,
        AosMetricsDemo,
        AosPhysicsDemo,
        AosPlaygroundDemo,
      ],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    enterClass: {
      control: 'select',
      options: [
        'n-anim-slide-up n-duration-700',
        'n-anim-slide-down n-duration-700',
        'n-anim-slide-left n-duration-700',
        'n-anim-slide-right n-duration-700',
        'n-anim-zoom-in n-duration-700',
        'n-anim-flip-up n-duration-700',
        'n-anim-blur-in n-duration-700',
        'n-anim-fade-in n-duration-700',
      ],
      table: { category: 'Inputs' },
    },
    leaveClass: {
      control: 'select',
      options: ['n-anim-fade-out', 'n-anim-scale-out', 'n-anim-zoom-out', ''],
      table: { category: 'Inputs' },
    },
    threshold: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      table: { category: 'Inputs' },
    },
    rootMargin: {
      control: 'text',
      table: { category: 'Inputs' },
    },
    once: {
      control: 'boolean',
      table: { category: 'Inputs' },
    },
    initialHidden: {
      control: 'boolean',
      table: { category: 'Inputs' },
    },
  },
  args: {
    enterClass: 'n-anim-zoom-in n-duration-700',
    leaveClass: 'n-anim-fade-out',
    threshold: 0.2,
    rootMargin: '0px 0px -20px 0px',
    once: false,
    initialHidden: true,
  },
};

export default meta;
type Story = StoryObj<NAnimateOnScrollDirective>;

export const Basic: Story = {
  name: 'Preview Showcase',
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:min(660px,92vw)">
        <div
          nAnimateOnScroll
          enterClass="n-anim-flip-up n-duration-700"
          style="padding:20px 16px;border-radius:16px;background:linear-gradient(135deg,#9333ea,#7c3aed);color:#fff;text-align:center;display:grid;justify-items:center;gap:8px"
        >
          <span style="width:36px;height:36px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
            <n-icon name="zap" size="xs" />
          </span>
          <strong style="font-size:15px">Bandwidth</strong>
          <span style="font-family:var(--n-font-mono);font-size:17px;font-weight:700">14.2 GB/s</span>
          <span style="font-size:11px;opacity:0.86">.n-anim-flip-up</span>
        </div>

        <div
          nAnimateOnScroll
          enterClass="n-anim-zoom-in n-duration-700 n-delay-150"
          style="padding:20px 16px;border-radius:16px;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;text-align:center;display:grid;justify-items:center;gap:8px"
        >
          <span style="width:36px;height:36px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
            <n-icon name="hard-drive" size="xs" />
          </span>
          <strong style="font-size:15px">Edge Storage</strong>
          <span style="font-family:var(--n-font-mono);font-size:17px;font-weight:700">99.98%</span>
          <span style="font-size:11px;opacity:0.86">.n-anim-zoom-in</span>
        </div>

        <div
          nAnimateOnScroll
          enterClass="n-anim-blur-in n-duration-700 n-delay-300"
          style="padding:20px 16px;border-radius:16px;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;text-align:center;display:grid;justify-items:center;gap:8px"
        >
          <span style="width:36px;height:36px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.55);display:inline-flex;align-items:center;justify-content:center">
            <n-icon name="arrow-up-down" size="xs" />
          </span>
          <strong style="font-size:15px">SSR Requests</strong>
          <span style="font-family:var(--n-font-mono);font-size:17px;font-weight:700">420k/min</span>
          <span style="font-size:11px;opacity:0.86">.n-anim-blur-in</span>
        </div>
      </div>
    `,
  }),
};

export const HeroReveal: Story = {
  name: 'Hero Reveal',
  render: () => ({ template: `<n-aos-hero-demo />` }),
};

export const EnterAndLeave: Story = {
  name: 'Enter & Leave',
  render: () => ({ template: `<n-aos-enter-leave-demo />` }),
};

export const StaggeredAvatars: Story = {
  name: 'Staggered Avatars',
  render: () => ({ template: `<n-aos-avatars-demo />` }),
};

export const TelemetryMetrics: Story = {
  name: 'Telemetry Metrics',
  render: () => ({ template: `<n-aos-metrics-demo />` }),
};

export const MotionPhysics: Story = {
  name: 'Motion Physics Lab',
  render: () => ({ template: `<n-aos-physics-demo />` }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <n-aos-playground-demo
        [enterClass]="enterClass"
        [leaveClass]="leaveClass"
        [threshold]="threshold"
        [rootMargin]="rootMargin"
        [once]="once"
        [initialHidden]="initialHidden"
      />
    `,
  }),
};
