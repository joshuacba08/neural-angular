import { Component, inject, signal } from '@angular/core';
import {
  NConfirmationService,
  NConfirmDialog,
  NConfirmPopup,
  NDialogComponent,
  NDrawerComponent,
  NPopoverComponent,
  NPopoverDirective,
  NToastComponent,
  NToastService,
  NTooltipDirective,
} from '@neuralangular/angular-ui';

/** Dialogs, popovers, tooltips and toasts in the cases that are easy to miss. */
@Component({
  selector: 'app-overlay-behavior-fields',
  imports: [
    NConfirmDialog,
    NConfirmPopup,
    NDialogComponent,
    NDrawerComponent,
    NPopoverComponent,
    NPopoverDirective,
    NToastComponent,
    NTooltipDirective,
  ],
  template: `
    <section aria-label="Overlay behavior">
      <button type="button" (click)="notice.set(true)">Open notice</button>
      <n-dialog [(visible)]="notice" header="Notice" [closable]="false">
        Nothing to press here.
      </n-dialog>

      <button type="button" (click)="palette.set(true)">Open palette</button>
      <button type="button">After palette</button>
      <n-dialog
        [(visible)]="palette"
        header="Palette"
        position="bottomleft"
        size="sm"
        [modal]="false"
      >
        <button type="button">Pick color</button>
      </n-dialog>

      <button type="button" (click)="sheet.set(true)">Open notes</button>
      <n-drawer [(visible)]="sheet" header="Notes" [closable]="false">
        Only text.
      </n-drawer>

      <button type="button" (click)="ask()">Ask</button>
      <button type="button" (click)="askLong()">Ask with details</button>
      <button type="button" (click)="askTwice()">Ask twice</button>
      <button type="button" (click)="askAccept()">Ask and suggest</button>
      <n-confirm-dialog
        key="probe"
        (accepted)="add('accepted')"
        (hide)="add('hidden')"
      />
      <button type="button" (click)="own.set(true)">Ask from the page</button>
      <button type="button" (click)="askOwn()">Ask from the service</button>
      <n-confirm-dialog
        key="own"
        header="Page question"
        [(visible)]="own"
        (hide)="add('own hidden')"
      >
        <button type="button" (click)="own.set(false)">Later</button>
      </n-confirm-dialog>
      <button type="button" (click)="unnamed.set(true)">Open viewer</button>
      <n-dialog [(visible)]="unnamed" ariaLabel="Photo viewer" maximizable>
        A photo.
      </n-dialog>
      <button type="button" (click)="askNear($event)">Ask here</button>
      <n-confirm-popup key="probe-popup" />
      <button type="button" (click)="confirmation.close()">Close all</button>
      <output aria-label="Overlay log">{{ log().join(' | ') }}</output>

      <button type="button" (click)="info.toggle($event)">Show info</button>
      <n-popover #info showCloseIcon>
        <p data-testid="info-text">
          A sentence that is long enough to reach the corner of the panel.
        </p>
      </n-popover>
      <button type="button" (click)="tall.toggle($event)">Show terms</button>
      <n-popover #tall>
        <div style="height: 3000px">Terms</div>
        <button type="button">Accept terms</button>
      </n-popover>
      <button type="button" [nPopover]="card" nPopoverTrigger="hover">
        Author
      </button>
      <ng-template #card><span>Joined in 2024</span></ng-template>

      <button
        type="button"
        nTooltip="This explanation has more words than fit in a single line of the bubble, so it needs several of them."
      >
        Long hint
      </button>
      <button type="button" [nTooltip]="copyHint()" (click)="copied.set(true)">
        Copy
      </button>
      <button
        type="button"
        nTooltip="On the edge"
        style="position: fixed; top: 0; right: 200px; z-index: 5"
      >
        Edge hint
      </button>

      <button type="button" (click)="notify()">Notify three times</button>
      <button type="button" (click)="toasts.show('Short', { duration: 700 })">
        Notify briefly
      </button>
      <button type="button" (click)="notifyInCenter()">Notify in center</button>
      <button type="button" (click)="seeded.set(true)">Show greeting</button>
      @if (seeded()) {
        <n-toast key="seeded" [life]="400" [initialMessages]="greeting" />
      }
    </section>
  `,
})
export class OverlayBehaviorFields {
  protected readonly confirmation = inject(NConfirmationService);
  protected readonly toasts = inject(NToastService);
  protected readonly notice = signal(false);
  protected readonly palette = signal(false);
  protected readonly sheet = signal(false);
  protected readonly own = signal(false);
  protected readonly unnamed = signal(false);
  protected readonly seeded = signal(false);
  protected readonly copied = signal(false);
  protected readonly log = signal<string[]>([]);
  protected readonly greeting = [{ summary: 'Welcome back' }];

  protected copyHint(): string {
    return this.copied() ? 'Copied' : 'Copy the link';
  }

  protected add(entry: string): void {
    this.log.update((log) => [...log, entry]);
  }

  protected ask(): void {
    this.confirmation.confirm({
      key: 'probe',
      header: 'Delete it?',
      message: 'It is gone for good.',
      severity: 'danger',
      acceptLabel: 'Delete',
      rejectLabel: 'Keep',
      accept: () => this.add('deleted'),
      reject: (reason) => this.add(`kept by ${reason}`),
    });
  }

  protected askLong(): void {
    this.confirmation.confirm({
      key: 'probe',
      header: 'Read this',
      message: 'A detail that matters. '.repeat(120),
      acceptLabel: 'Agree',
    });
  }

  protected askTwice(): void {
    this.confirmation.confirm({
      key: 'probe',
      header: 'First',
      reject: (reason) => this.add(`first ${reason}`),
    });
    this.confirmation.confirm({
      key: 'probe',
      header: 'Second',
      accept: () => this.add('second accepted'),
    });
  }

  protected askAccept(): void {
    this.confirmation.confirm({
      key: 'probe',
      header: 'Continue?',
      acceptLabel: 'Continue',
      defaultFocus: 'accept',
    });
  }

  protected askOwn(): void {
    this.confirmation.confirm({ key: 'own', header: 'Service question' });
  }

  protected askNear(event: Event): void {
    this.confirmation.confirm({
      key: 'probe-popup',
      target: event.currentTarget,
      header: 'Archive it?',
      message: 'You can restore it later.',
    });
  }

  protected notifyInCenter(): void {
    for (const text of ['Center one', 'Center two. '.repeat(20)]) {
      this.toasts.show(text, { position: 'center', sticky: true });
    }
  }

  protected notify(): void {
    const position = 'top-left';
    this.toasts.show('First toast', { position, sticky: true });
    this.toasts.show('Second toast. '.repeat(20), { position, sticky: true });
    this.toasts.show('Third toast', { position, sticky: true });
  }
}
