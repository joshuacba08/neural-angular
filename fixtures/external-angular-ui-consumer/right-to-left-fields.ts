import { Component, inject, signal } from '@angular/core';
import {
  NBadgeDirective,
  NCarousel,
  NCarouselItemTemplate,
  NContextMenu,
  NDatePicker,
  NDialogComponent,
  NDrawerComponent,
  NDrawerService,
  type NDrawerPosition,
  NGallery,
  NIcon,
  NInputNumber,
  NInputOtp,
  NMenubar,
  type NMenuItem,
  NPopoverComponent,
  NProgress,
  NRating,
  NSelect,
  NSlider,
  NSplitView,
  NSwitch,
  NTabItem,
  NTabs,
  NTieredMenu,
  NToastComponent,
  NMessageService,
  NToastService,
  NTooltipDirective,
  type NTooltipPosition,
  NTree,
  type NTreeNode,
} from '@neuralangular/angular-ui';

const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/%3E';

/** Components inside `dir="rtl"`, in a page that reads from left to right. */
@Component({
  selector: 'app-right-to-left-fields',
  imports: [
    NBadgeDirective,
    NCarousel,
    NCarouselItemTemplate,
    NContextMenu,
    NDatePicker,
    NDialogComponent,
    NDrawerComponent,
    NGallery,
    NIcon,
    NInputNumber,
    NInputOtp,
    NMenubar,
    NPopoverComponent,
    NProgress,
    NRating,
    NSelect,
    NSlider,
    NSplitView,
    NSwitch,
    NTabItem,
    NTabs,
    NTieredMenu,
    NToastComponent,
    NTooltipDirective,
    NTree,
  ],
  template: `
    <section
      aria-label="Right to left"
      dir="rtl"
      style="width: 640px; max-width: 100%; margin-inline: auto"
    >
      <n-tabs ariaLabel="RTL tabs" [(value)]="tab">
        <n-tab-item value="one" label="First" />
        <n-tab-item value="two" label="Second" />
        <n-tab-item value="three" label="Third" />
      </n-tabs>
      <n-slider ariaLabel="RTL slider" [(value)]="amount" />
      <n-switch label="RTL switch" [(checked)]="on" />
      <n-progress ariaLabel="RTL progress" [value]="25" />
      <n-rating ariaLabel="RTL rating" showValue [value]="4" />
      <n-input-number ariaLabel="RTL number" [value]="-5" />
      <n-input-otp ariaLabel="RTL code" [length]="4" />
      <n-datepicker label="RTL date" [value]="day" />
      <n-split-view ariaLabel="RTL panes" style="height: 80px">
        <div panelFirst data-rtl="first">Files</div>
        <div panelSecond data-rtl="second">Editor</div>
      </n-split-view>
      <n-tree ariaLabel="RTL tree" [data]="nodes" />
      <n-carousel
        ariaLabel="RTL carousel"
        [value]="['One', 'Two', 'Three']"
        [numVisible]="1"
        [(page)]="page"
      >
        <ng-template nCarouselItem let-item>{{ item }}</ng-template>
      </n-carousel>
      <output aria-label="RTL page">{{ page() }}</output>
      <n-gallery
        style="width: 300px"
        thumbnailsPosition="start"
        [items]="pictures"
        [(activeIndex)]="image"
      />
      <output aria-label="RTL image">{{ image() }}</output>

      <n-icon name="chevron-right" data-rtl="chevron" />
      <n-icon name="chevron-left" data-rtl="arrow" />
      <n-icon name="chevron-left" [flipRtl]="false" data-rtl="fixed" />
      <n-icon name="zap" data-rtl="plain" />
      <n-icon name="zap" flipRtl data-rtl="turned" />
      <button type="button" nBadge="120" [nBadgeMax]="99">RTL inbox</button>

      <n-menubar ariaLabel="RTL bar" [model]="files" />
      <n-tiered-menu ariaLabel="RTL tiers" [model]="files" />
      <n-context-menu #context ariaLabel="RTL context" [model]="files" />
      <p data-rtl="target" (contextmenu)="context.show($event)">Press here</p>
      <n-select label="RTL plan" [options]="plans" />

      @for (side of sides; track side) {
        <button
          type="button"
          style="margin-inline: 120px"
          [nTooltip]="'Tip ' + side"
          [nTooltipPosition]="side"
        >
          RTL tip {{ side }}
        </button>
        <button
          type="button"
          style="margin-inline: 220px"
          (click)="info.toggle($event)"
        >
          RTL info {{ side }}
        </button>
        <n-popover #info [position]="side">Info {{ side }}</n-popover>
        <button type="button" (click)="show(side)">
          RTL drawer {{ side }}
        </button>
      }
      <n-drawer header="RTL drawer" [position]="edge()" [(visible)]="drawer" />
      <n-drawer header="RTL usual" [(visible)]="usual" />
      <button type="button" (click)="usual.set(true)">RTL drawer usual</button>
      <button type="button" (click)="dialog.set(true)">RTL dialog</button>
      <n-dialog
        header="RTL corner"
        position="topstart"
        size="sm"
        [(visible)]="dialog"
      />
      <button type="button" (click)="message()">RTL message</button>
      <n-toast key="rtl" />
    </section>
    <button type="button" (click)="toast()">RTL toast</button>
    <button type="button" (click)="openService()">RTL service drawer</button>
  `,
})
export class RightToLeftFields {
  private readonly toasts = inject(NToastService);
  private readonly drawers = inject(NDrawerService);
  private readonly messages = inject(NMessageService);

  protected readonly tab = signal('one');
  protected readonly amount = signal(20);
  protected readonly on = signal(false);
  protected readonly day = new Date(2026, 4, 13);
  protected readonly page = signal(0);
  protected readonly image = signal(0);
  protected readonly drawer = signal(false);
  protected readonly usual = signal(false);
  protected readonly dialog = signal(false);
  protected readonly edge = signal<NDrawerPosition>('end');
  protected readonly sides: (NTooltipPosition & NDrawerPosition)[] = [
    'start',
    'end',
    'left',
    'right',
  ];
  protected readonly plans = [
    { label: 'Free', value: 'free' },
    { label: 'Team', value: 'team' },
  ];
  protected readonly pictures = ['One', 'Two', 'Three'].map((alt) => ({
    src: picture,
    alt,
  }));
  protected readonly nodes: NTreeNode[] = [
    { label: 'Source', children: [{ label: 'App' }] },
  ];
  protected readonly files: NMenuItem[] = [
    {
      label: 'Share',
      shortcut: 'Ctrl+S',
      items: [{ label: 'Link' }, { label: 'Mail' }],
    },
    { label: 'Rename' },
  ];

  protected show(side: NDrawerPosition): void {
    this.edge.set(side);
    this.drawer.set(true);
  }

  protected message(): void {
    this.messages.add({ key: 'rtl', summary: 'RTL saved', sticky: true });
  }

  protected toast(): void {
    this.toasts.show('RTL notice', { duration: 0 });
  }

  protected openService(): void {
    this.drawers.open(NProgress, { title: 'RTL service' });
  }
}
