import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { injectNFlow, injectNFlowMessages } from '@neuralangular/angular-flow';
import {
  getPrintLayout,
  type NFlowPrintLayoutOptions,
} from '@neuralangular/angular-flow/core';

import { drawFlow, type Drawing } from './drawing.js';
import {
  exportFlowImage,
  rasterize,
  saveFlowFile,
  type NFlowImageOptions,
} from './image.js';
import { PAPER_LOOK, printDrawing, type NFlowPrintOptions } from './print.js';

/** What people can do in `<n-flow-export>`. */
export type NFlowExportAction = 'png' | 'jpeg' | 'svg' | 'json' | 'print';

/** Room between the menu, its button and the sides of the window. */
const MARGIN = 8;
const MOST_SHEETS = 64;
/** Width of the window. A preview of the same size has all its lines. */
const PREVIEW_SIZE = 520;

type Paper = 'a4' | 'a3' | 'letter' | 'legal';
type Orientation = 'auto' | 'portrait' | 'landscape';

/**
 * Button that saves the flow as an image or a file, and prints it on one or
 * several sheets. It goes inside `<n-flow-controls>`, or in a panel of yours.
 */
@Component({
  selector: 'n-flow-export',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-layout-menu', '(focusout)': 'onFocusOut($event)' },
  template: `
    <button
      #trigger
      type="button"
      class="nf-controls__btn"
      [class.nf-controls__btn--active]="isOpen() || isBusy()"
      [title]="t.exportMenu"
      [attr.aria-label]="t.exportMenu"
      aria-haspopup="menu"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-disabled]="isBusy() || null"
      (click)="press()"
      (keydown.arrowdown)="openWithKey($event)"
      (keydown.arrowup)="openWithKey($event)"
    >
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        @if (isBusy()) {
          <circle
            class="nf-layout-menu__turn"
            cx="8"
            cy="8"
            r="5.8"
            stroke-dasharray="24 13"
          />
        } @else {
          <path
            d="M8 2.5v7.5M5 7l3 3 3-3M2.75 10.5v1.75c0 .7.55 1.25 1.25 1.25h8c.7 0 1.25-.55 1.25-1.25V10.5"
          />
        }
      </svg>
    </button>

    @if (isOpen()) {
      <div
        #menu
        class="nf-menu"
        popover="manual"
        role="menu"
        tabindex="-1"
        [attr.aria-label]="t.exportMenu"
        (keydown)="onKeyDown($event)"
      >
        @if (hasFailed()) {
          <div class="nf-menu__title" role="alert">{{ t.exportFailed }}</div>
        }
        @for (action of actions(); track action) {
          <button
            type="button"
            class="nf-menu__item"
            role="menuitem"
            tabindex="-1"
            (pointerenter)="focusItem($event)"
            (click)="choose(action)"
          >
            <span class="nf-menu__label">{{ t.exportActions[action] }}</span>
          </button>
        }
      </div>
    }

    @if (drawing(); as drawn) {
      <dialog
        #dialog
        class="nf-print"
        [attr.aria-labelledby]="titleId"
        (close)="closePrint()"
        (keydown)="$event.stopPropagation()"
        (pointerdown)="$event.stopPropagation()"
      >
        <h2 class="nf-print__title" [id]="titleId">{{ t.printFlow }}</h2>
        <svg
          class="nf-print__preview"
          [attr.viewBox]="previewBox()"
          aria-hidden="true"
        >
          @for (sheet of papers(); track $index) {
            <rect
              class="nf-print__paper"
              [attr.x]="sheet.x"
              [attr.y]="sheet.y"
              [attr.width]="sheet.width"
              [attr.height]="sheet.height"
            />
          }
          <image
            [attr.href]="drawn.url"
            [attr.x]="drawn.area.x"
            [attr.y]="drawn.area.y"
            [attr.width]="drawn.area.width"
            [attr.height]="drawn.area.height"
          />
          @for (sheet of papers(); track $index) {
            <rect
              class="nf-print__edge"
              [attr.x]="sheet.x"
              [attr.y]="sheet.y"
              [attr.width]="sheet.width"
              [attr.height]="sheet.height"
            />
          }
        </svg>
        <p class="nf-print__summary" role="status">
          {{ t.printSummary(layout()!.columns, layout()!.rows, percent()) }}
        </p>
        <div class="nf-print__fields">
          <fieldset class="nf-print__choice">
            <legend>{{ t.paper }}</legend>
            @for (item of paperNames; track item) {
              <label>
                <input
                  type="radio"
                  [name]="titleId + '-paper'"
                  [checked]="paper() === item"
                  (change)="paper.set(item)"
                />
                <span>{{ t.papers[item] }}</span>
              </label>
            }
          </fieldset>
          <fieldset class="nf-print__choice">
            <legend>{{ t.orientation }}</legend>
            @for (item of orientationNames; track item) {
              <label>
                <input
                  type="radio"
                  [name]="titleId + '-orientation'"
                  [checked]="orientation() === item"
                  (change)="orientation.set(item)"
                />
                <span>{{ t.orientations[item] }}</span>
              </label>
            }
          </fieldset>
          <div
            class="nf-print__sheets"
            role="group"
            [attr.aria-label]="t.mostSheets"
          >
            <span aria-hidden="true">{{ t.mostSheets }}</span>
            <button
              type="button"
              [attr.aria-label]="t.fewerSheets"
              [attr.aria-disabled]="sheets() <= 1 || null"
              (click)="changeSheets(-1)"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 8h9" />
              </svg>
            </button>
            <span class="nf-print__count">{{ sheets() }}</span>
            <button
              type="button"
              [attr.aria-label]="t.moreSheets"
              [attr.aria-disabled]="sheets() >= mostSheets || null"
              (click)="changeSheets(1)"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 8h9M8 3.5v9" />
              </svg>
            </button>
          </div>
        </div>
        <div class="nf-print__actions">
          <button
            type="button"
            class="nf-print__button"
            (click)="dialog.close()"
          >
            {{ t.cancel }}
          </button>
          <button
            type="button"
            class="nf-print__button nf-print__button--main"
            (click)="print()"
          >
            {{ t.print }}
          </button>
        </div>
      </dialog>
    }
  `,
})
export class NFlowExportComponent {
  protected readonly store = injectNFlow();
  protected readonly t = injectNFlowMessages();
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly trigger =
    viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  /** What is in the menu, in order. */
  readonly actions = input<readonly NFlowExportAction[]>([
    'png',
    'jpeg',
    'svg',
    'json',
    'print',
  ]);
  /** Name of the files, without the extension. It is also the title of what is printed. */
  readonly fileName = input('flow');
  /** Options for the images, such as `scale` or `background`. */
  readonly imageOptions = input<NFlowImageOptions>({});
  /** Options of the print, and the first values of its window. */
  readonly printOptions = input<NFlowPrintOptions>({});
  /** Opens the print window with Ctrl or Cmd plus P when the focus is on the canvas. */
  readonly printShortcut = input(true, { transform: booleanAttribute });

  /** Emits the error when it was not possible to draw the flow. */
  readonly exportError = output<unknown>();

  protected readonly titleId = `${this.store.instanceId}-print`;
  protected readonly paperNames = ['a4', 'a3', 'letter', 'legal'] as const;
  protected readonly orientationNames = [
    'auto',
    'portrait',
    'landscape',
  ] as const;
  protected readonly mostSheets = MOST_SHEETS;

  protected readonly isOpen = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly hasFailed = signal(false);
  protected readonly drawing = signal<(Drawing & { url: string }) | null>(null);
  protected readonly paper = signal<Paper | null>('a4');
  protected readonly orientation = signal<Orientation>('auto');
  protected readonly sheets = signal(1);

  private readonly layoutOptions = computed<NFlowPrintLayoutOptions>(() => {
    const { paper, scale, sheets } = this.printOptions();
    return {
      ...this.printOptions(),
      paper: this.paper() ?? paper,
      orientation: this.orientation(),
      // What people choose in the window goes before.
      ...(this.sheetsChanged() ||
      (scale === undefined && typeof sheets !== 'object')
        ? { scale: undefined, sheets: this.sheets() }
        : {}),
    };
  });
  private readonly sheetsChanged = signal(false);
  protected readonly layout = computed(() => {
    const drawing = this.drawing();
    return drawing && getPrintLayout(drawing.area, this.layoutOptions());
  });
  protected readonly percent = computed(() =>
    Math.max(1, Math.round(this.layout()!.scale * 100)),
  );
  /** The sheets with their borders, in coordinates of the graph. */
  protected readonly papers = computed(() => {
    const { sheets, margin, scale } = this.layout()!;
    const border = margin / scale;
    // With more than one, they are as they will be once they are put together.
    return sheets.map(({ area }) =>
      sheets.length > 1
        ? area
        : {
            x: area.x - border,
            y: area.y - border,
            width: area.width + border * 2,
            height: area.height + border * 2,
          },
    );
  });
  protected readonly previewBox = computed(() => {
    const papers = this.papers();
    const first = papers[0];
    const last = papers[papers.length - 1];
    const width = last.x + last.width - first.x;
    const height = last.y + last.height - first.y;
    const edge = Math.max(width, height) / 100;
    return [
      first.x - edge,
      first.y - edge,
      width + edge * 2,
      height + edge * 2,
    ].join(' ');
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.closePrint());
    afterNextRender(() => {
      const document = this.host.ownerDocument;
      const close = (event: Event) => {
        if (!this.host.contains(event.target as Node)) {
          this.isOpen.set(false);
        }
      };
      for (const type of ['pointerdown', 'wheel', 'scroll'] as const) {
        document.addEventListener(type, close, {
          capture: true,
          passive: true,
        });
        destroyRef.onDestroy(() =>
          document.removeEventListener(type, close, { capture: true }),
        );
      }
      const canvas = this.host.closest<HTMLElement>('.nf-flow');
      const onKey = (event: KeyboardEvent) => {
        if (
          event.key.toLowerCase() === 'p' &&
          (event.ctrlKey || event.metaKey) &&
          !event.shiftKey &&
          !event.altKey &&
          this.printShortcut() &&
          this.actions().includes('print')
        ) {
          event.preventDefault();
          void this.openPrint();
        }
      };
      canvas?.addEventListener('keydown', onKey);
      destroyRef.onDestroy(() => canvas?.removeEventListener('keydown', onKey));
    });
  }

  /** Opens the window to choose the paper and print. */
  async openPrint(): Promise<void> {
    if (this.isBusy() || this.drawing()) {
      return;
    }
    await this.work(async () => {
      const options = this.printOptions();
      const drawing = await drawFlow(this.store, { ...PAPER_LOOK, ...options });
      const { width, height } = drawing.area;
      const preview = await rasterize(
        drawing,
        Math.min(
          2,
          (PREVIEW_SIZE * devicePixelRatio) / Math.max(width, height),
        ),
        'png',
      );
      this.paper.set(
        typeof options.paper === 'object' ? null : (options.paper ?? 'a4'),
      );
      this.orientation.set(options.orientation ?? 'auto');
      this.sheetsChanged.set(false);
      this.drawing.set({
        ...drawing,
        url: URL.createObjectURL(preview.blob),
      });
      const { columns, rows } = getPrintLayout(drawing.area, options);
      this.sheets.set(
        typeof options.sheets === 'number' ? options.sheets : columns * rows,
      );
    });
    afterNextRender(() => this.dialog()?.nativeElement.showModal(), {
      injector: this.injector,
    });
  }

  protected closePrint(): void {
    const drawing = this.drawing();
    if (drawing) {
      URL.revokeObjectURL(drawing.url);
      this.drawing.set(null);
    }
  }

  protected changeSheets(step: number): void {
    const next = this.sheets() + step;
    if (next >= 1 && next <= MOST_SHEETS) {
      this.sheets.set(next);
      this.sheetsChanged.set(true);
    }
  }

  protected async print(): Promise<void> {
    const drawing = this.drawing()!;
    const title = this.printOptions().title ?? this.fileName();
    const options: NFlowPrintOptions = {
      label: ({ row, column }, index, { sheets }) =>
        sheets.length > 1
          ? this.t.sheetLabel(
              title,
              index + 1,
              sheets.length,
              row + 1,
              column + 1,
            )
          : '',
      ...this.layoutOptions(),
      title,
    };
    this.dialog()?.nativeElement.close();
    await this.work(() => printDrawing(drawing, options));
  }

  protected async choose(action: NFlowExportAction): Promise<void> {
    this.close();
    if (action === 'print') {
      await this.openPrint();
      return;
    }
    await this.work(async () => {
      const file = `${this.fileName()}.${action === 'jpeg' ? 'jpg' : action}`;
      if (action === 'json') {
        saveFlowFile(JSON.stringify(this.store.toObject(), null, 2), file);
      } else {
        const { blob } = await exportFlowImage(this.store, {
          title: this.fileName(),
          ...this.imageOptions(),
          format: action,
        });
        saveFlowFile(blob, file);
      }
      this.store.announce(this.t.exported(file));
    });
  }

  private async work(task: () => Promise<unknown>): Promise<void> {
    if (this.isBusy()) {
      return;
    }
    this.isBusy.set(true);
    this.hasFailed.set(false);
    this.store.announce(this.t.exporting);
    try {
      await task();
    } catch (error) {
      this.hasFailed.set(true);
      this.exportError.emit(error);
      console.error(error);
    } finally {
      this.isBusy.set(false);
    }
    if (this.hasFailed()) {
      this.open();
    }
  }

  protected press(): void {
    if (this.isBusy()) {
      return;
    }
    if (this.isOpen()) {
      this.close();
    } else {
      this.hasFailed.set(false);
      this.open();
    }
  }

  protected openWithKey(event: Event): void {
    if (!this.isBusy()) {
      event.preventDefault();
      event.stopPropagation();
      this.hasFailed.set(false);
      this.open();
    }
  }

  private open(): void {
    this.isOpen.set(true);
    afterNextRender(
      () => {
        const menu = this.menu()?.nativeElement;
        if (!menu) {
          return;
        }
        menu.showPopover?.();
        const button = this.trigger().nativeElement.getBoundingClientRect();
        const { innerWidth, innerHeight } = menu.ownerDocument.defaultView!;
        const { offsetWidth: width, offsetHeight: height } = menu;
        const above = button.top - height - MARGIN;
        const top = above >= MARGIN ? above : button.bottom + MARGIN;
        menu.style.left = `${Math.max(MARGIN, Math.min(button.left, innerWidth - width - MARGIN))}px`;
        menu.style.top = `${Math.max(MARGIN, Math.min(top, innerHeight - height - MARGIN))}px`;
        menu.querySelector('button')?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private close(): void {
    this.trigger().nativeElement.focus({ preventScroll: true });
    this.isOpen.set(false);
  }

  protected focusItem(event: Event): void {
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
  }

  protected onKeyDown(event: KeyboardEvent): void {
    // The keys are for the menu, not for the toolbar or the selected nodes.
    event.stopPropagation();
    const items = [
      ...this.menu()!.nativeElement.querySelectorAll<HTMLElement>(
        '[role="menuitem"]',
      ),
    ];
    const index = items.indexOf(event.target as HTMLElement);
    const next = {
      ArrowDown: index + 1,
      ArrowUp: index < 0 ? -1 : index - 1,
      Home: 0,
      End: -1,
    }[event.key];
    if (next !== undefined) {
      items[(next + items.length) % items.length]?.focus();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      this.close();
    } else {
      return;
    }
    event.preventDefault();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.contains(next)) {
      this.isOpen.set(false);
    }
  }
}
