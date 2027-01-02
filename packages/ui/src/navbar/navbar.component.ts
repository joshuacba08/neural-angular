import { Location, PlatformLocation } from '@angular/common';
import {
  afterRenderEffect,
  type AfterViewChecked,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  type Signal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { NBadge } from '../badge/badge.component.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { matchUrl, parseUrl } from './navbar-url.js';
import type { NNavbarAlign, NNavbarVariant } from './navbar.types.js';

/** Place of the indicator: the distance to each side of the list. */
interface IndicatorBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface CurrentItem {
  item: NNavbarItem;
  page: boolean;
}

let nextNavbarId = 0;

/**
 * Main navigation at the top of a site or app. It finds the link of the current
 * URL, and its indicator slides from one link to the next. In a narrow space the
 * links go to a menu.
 */
@Component({
  selector: 'n-navbar',
  standalone: true,
  host: {
    '[class.n-navbar-host--sticky]': 'sticky()',
    '[class.n-navbar-host--open]': 'open()',
    '(keydown.escape)': 'closeWithKey($event)',
    '(focusout)': 'closeOnFocusOut($event)',
    '(document:pointerdown)': 'closeOutside($event)',
  },
  template: `
    <nav
      class="n-navbar"
      [class.n-navbar--line]="variant() === 'line'"
      [class.n-navbar--pill]="variant() === 'pill'"
      [class.n-navbar--center]="align() === 'center'"
      [class.n-navbar--end]="align() === 'end'"
      [class.n-navbar--bordered]="bordered()"
      [class.n-navbar--collapsible]="collapsible()"
      [class.n-navbar--open]="open()"
      [attr.aria-label]="ariaLabel()"
    >
      @if (collapsible()) {
        <button
          #toggle
          type="button"
          class="n-navbar__toggle"
          [attr.aria-label]="menuLabel()"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="panelId"
          (click)="open.set(!open())"
        >
          <span class="n-navbar__burger" aria-hidden="true"></span>
        </button>
      }
      <ng-content select="[nNavbarBrand]" />
      <div class="n-navbar__panel" [id]="panelId">
        <div class="n-navbar__clip">
          <div #list class="n-navbar__items">
            <span
              class="n-navbar__indicator"
              aria-hidden="true"
              [class.n-navbar__indicator--visible]="box() && current()"
              [class.n-navbar__indicator--moving]="motion() !== 'none'"
              [class.n-navbar__indicator--back]="motion() === 'back'"
              [style.top.px]="box()?.top"
              [style.right.px]="box()?.right"
              [style.bottom.px]="box()?.bottom"
              [style.left.px]="box()?.left"
            ></span>
            <ng-content />
          </div>
        </div>
      </div>
      <ng-content select="[nNavbarEnd]" />
    </nav>
  `,
  styles: [
    `
      :host {
        position: relative;
        z-index: var(--n-z-sticky);
        display: block;
        flex: none;
        min-width: 0;
        container: n-navbar / inline-size;
      }

      :host(.n-navbar-host--sticky) {
        position: sticky;
        top: 0;
      }

      /* Its menu goes over other sticky bars of the page. */
      :host(.n-navbar-host--open) {
        z-index: calc(var(--n-z-sticky) + 1);
      }

      .n-navbar {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--n-space-4);
        box-sizing: border-box;
        min-height: calc(var(--n-navbar-height) + var(--n-safe-top));
        padding: var(--n-safe-top) max(var(--n-space-5), var(--n-safe-right)) 0
          max(var(--n-space-5), var(--n-safe-left));
        background: var(--n-toolbar-bg);
        color: var(--n-text-1);
        backdrop-filter: blur(20px);
      }

      .n-navbar--bordered {
        box-shadow: inset 0 -1px 0 var(--n-toolbar-border);
      }

      :host ::ng-deep [nNavbarBrand],
      :host ::ng-deep [nNavbarEnd] {
        display: flex;
        flex: none;
        align-items: center;
        gap: var(--n-space-2);
        min-width: 0;
      }

      :host ::ng-deep [nNavbarBrand] {
        color: var(--n-text-1);
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-16);
        font-weight: var(--n-font-weight-bold);
        text-decoration: none;
      }

      :host ::ng-deep [nNavbarBrand]:focus-visible {
        border-radius: var(--n-radius-xs);
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 4px;
      }

      .n-navbar__panel {
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
      }

      .n-navbar__clip {
        display: flex;
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
      }

      .n-navbar__items {
        position: relative;
        display: flex;
        flex: none;
        align-items: stretch;
        gap: var(--n-space-1);
        margin-inline-end: auto;
      }

      .n-navbar--center .n-navbar__items {
        margin-inline: auto;
      }

      .n-navbar--end .n-navbar__items {
        margin-inline: auto 0;
      }

      .n-navbar--pill .n-navbar__items {
        align-items: center;
      }

      .n-navbar__indicator {
        position: absolute;
        opacity: 0;
        pointer-events: none;
        transition: opacity var(--n-transition-base);
      }

      .n-navbar__indicator--visible {
        opacity: 1;
      }

      /* The side in front arrives first, so the indicator stretches. */
      .n-navbar__indicator--moving {
        transition:
          opacity var(--n-transition-base),
          top var(--n-transition-spatial-default),
          bottom var(--n-transition-spatial-default),
          right var(--n-duration-base) var(--n-ease-standard),
          left var(--n-duration-slow) var(--n-ease-standard);
      }

      .n-navbar__indicator--back {
        transition:
          opacity var(--n-transition-base),
          top var(--n-transition-spatial-default),
          bottom var(--n-transition-spatial-default),
          right var(--n-duration-slow) var(--n-ease-standard),
          left var(--n-duration-base) var(--n-ease-standard);
      }

      .n-navbar--line .n-navbar__indicator::after {
        position: absolute;
        inset: auto var(--n-space-3) 0;
        height: 2px;
        border-radius: 2px 2px 0 0;
        background: var(--n-gradient-primary-secondary);
        content: '';
      }

      .n-navbar--pill .n-navbar__indicator {
        border-radius: var(--n-radius-full);
        background: color-mix(in srgb, var(--n-color-primary) 16%, transparent);
      }

      .n-navbar__toggle {
        display: none;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
        margin-inline-start: calc(-1 * var(--n-space-2));
        padding: 0;
        border: 0;
        border-radius: var(--n-radius-full);
        background: transparent;
        color: inherit;
        cursor: pointer;
        transition: background var(--n-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      @media (hover: hover) {
        .n-navbar__toggle:hover {
          background: rgb(var(--n-ink) / 0.06);
        }
      }

      .n-navbar__toggle:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      /* Two lines that cross when the menu opens. */
      .n-navbar__burger {
        position: relative;
        width: 18px;
        height: 12px;
      }

      .n-navbar__burger::before,
      .n-navbar__burger::after {
        position: absolute;
        right: 0;
        left: 0;
        border-top: 2px solid currentColor;
        border-radius: 1px;
        transition: transform var(--n-transition-spatial-default);
        content: '';
      }

      .n-navbar__burger::before {
        top: 1px;
      }

      .n-navbar__burger::after {
        bottom: 1px;
      }

      .n-navbar--open .n-navbar__burger::before {
        transform: translateY(4px) rotate(45deg);
      }

      .n-navbar--open .n-navbar__burger::after {
        transform: translateY(-4px) rotate(-45deg);
      }

      @container n-navbar (max-width: 640px) {
        .n-navbar--collapsible {
          gap: var(--n-space-3);
        }

        .n-navbar--collapsible ::ng-deep [nNavbarEnd] {
          margin-inline-start: auto;
        }

        .n-navbar--collapsible .n-navbar__toggle {
          display: inline-flex;
        }

        .n-navbar--collapsible .n-navbar__panel {
          position: absolute;
          top: 100%;
          right: 0;
          left: 0;
          display: grid;
          grid-template-rows: 0fr;
          visibility: hidden;
          background: var(--n-surface-1);
          transition:
            grid-template-rows var(--n-transition-base),
            visibility 0s var(--n-duration-base);
        }

        .n-navbar--collapsible.n-navbar--open .n-navbar__panel {
          grid-template-rows: 1fr;
          visibility: visible;
          box-shadow: var(--n-elevation-3);
          transition: grid-template-rows var(--n-transition-base);
        }

        .n-navbar--collapsible .n-navbar__clip {
          display: block;
          min-height: 0;
          max-height: calc(100vh - var(--n-navbar-height) - var(--n-safe-top));
          max-height: calc(100dvh - var(--n-navbar-height) - var(--n-safe-top));
          overflow: hidden auto;
        }

        .n-navbar--collapsible .n-navbar__items {
          flex-direction: column;
          align-items: stretch;
          margin: var(--n-space-2) max(var(--n-space-2), var(--n-safe-right))
            var(--n-space-3) max(var(--n-space-2), var(--n-safe-left));
        }

        .n-navbar--collapsible.n-navbar--line .n-navbar__indicator::after {
          inset-block: 8px;
          inset-inline: 0 auto;
          width: 3px;
          height: auto;
          border-radius: 3px;
        }

        .n-navbar--collapsible.n-navbar--pill .n-navbar__indicator {
          border-radius: var(--n-radius-md);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-navbar__indicator,
        .n-navbar__burger::before,
        .n-navbar__burger::after,
        .n-navbar .n-navbar__panel,
        .n-navbar.n-navbar--open .n-navbar__panel {
          transition: none !important;
        }
      }

      @media (forced-colors: active) {
        .n-navbar--bordered {
          border-bottom: 1px solid CanvasText;
        }

        /* The current link gets the selection color instead. */
        .n-navbar__indicator {
          display: none;
        }
      }
    `,
  ],
})
export class NNavbar {
  protected readonly t = injectNeuralMessages();
  /** Line below the current link, or a rounded shape behind it. */
  readonly variant = input<NNavbarVariant>('line');
  /** Where the links go between the brand and the end area. */
  readonly align = input<NNavbarAlign>('start');
  /** Keeps the bar at the top of its scroll container. */
  readonly sticky = input(false, { transform: booleanAttribute });
  /** Draws a line below the bar. */
  readonly bordered = input(true, { transform: booleanAttribute });
  /**
   * Moves the links to a menu when the bar is 640px wide or less. Without it
   * they stay in the bar, which can scroll to the sides.
   */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** Whether the menu of a narrow bar is open. */
  readonly open = model(false);
  /** Accessible name of the navigation. */
  readonly ariaLabel = input(this.t.mainNavigation);
  /** Accessible name of the button that opens the menu of a narrow bar. */
  readonly menuLabel = input(this.t.menu);

  /** @internal */
  protected readonly panelId = `n-navbar-panel-${++nextNavbarId}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly location = inject(Location);
  private readonly platform = inject(PlatformLocation);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>('toggle');
  private readonly items = contentChildren<NNavbarItem>(
    forwardRef(() => NNavbarItem),
    { descendants: true },
  );

  /** Changes with the router, `Location` and the buttons of the browser. */
  private readonly path = signal(this.readPath());
  /** @internal The only item that is the current one. */
  readonly current: Signal<CurrentItem | null> = computed(
    () => this.findCurrent(),
    { equal: (a, b) => a?.item === b?.item && a?.page === b?.page },
  );

  /** Changes when the list or one of its items has another size. */
  private readonly layout = signal(0);
  protected readonly box = signal<IndicatorBox | null>(null);
  protected readonly motion = signal<'none' | 'forward' | 'back'>('none');
  /** @internal Whether the indicator has its place. Never on the server. */
  readonly measured = computed(() => this.box() !== null);
  private measuredItem: NNavbarItem | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(
      this.location.onUrlChange(() => {
        const path = this.readPath();
        // The router also reports its first navigation, to the same URL.
        if (path !== this.path()) {
          this.path.set(path);
          this.open.set(false);
        }
      }),
    );

    afterRenderEffect({
      earlyRead: () => {
        this.layout();
        this.variant();
        const item = this.current()?.item ?? null;
        untracked(() => this.moveIndicator(item));
      },
    });

    afterRenderEffect((onCleanup) => {
      const observer = new ResizeObserver(() =>
        this.layout.update((count) => count + 1),
      );
      observer.observe(this.list().nativeElement);
      for (const item of this.items()) {
        observer.observe(item.element);
      }
      onCleanup(() => observer.disconnect());
    });
  }

  /** @internal */
  closeMenu(): void {
    this.open.set(false);
  }

  protected closeWithKey(event: Event): void {
    if (this.open()) {
      event.preventDefault();
      this.open.set(false);
      this.toggle()?.nativeElement.focus();
    }
  }

  protected closeOnFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) {
      this.open.set(false);
    }
  }

  protected closeOutside(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node | null)) {
      this.open.set(false);
    }
  }

  private readPath(): string {
    return this.location.path(true) || '/';
  }

  private findCurrent(): CurrentItem | null {
    const items = this.items();
    const chosen = items.find((item) => item.active() === true);
    if (chosen) {
      return { item: chosen, page: true };
    }
    const base = parseUrl(
      this.platform.getBaseHrefFromDOM() ?? '',
      this.platform.href,
    )?.href;
    const address = (path: string) =>
      parseUrl(this.location.prepareExternalUrl(path), base);
    const url = address(this.path());
    const home = address('/');
    if (!url || !home) {
      return null;
    }
    let current: CurrentItem | null = null;
    let best = -1;
    for (const item of items) {
      const href = item.href();
      const link = href === null ? null : parseUrl(href, base);
      if (!link || item.active() === false) {
        continue;
      }
      const match = matchUrl(link, url, home, item.exact());
      if (match && match.score > best) {
        best = match.score;
        current = { item, page: match.page };
      }
    }
    return current;
  }

  private moveIndicator(item: NNavbarItem | null): void {
    const previous = this.measuredItem;
    this.measuredItem = item;
    if (!item) {
      return;
    }
    const list = this.list().nativeElement;
    const { offsetWidth: width, offsetHeight: height } = item.element;
    if (width === 0) {
      return;
    }
    let left = 0;
    let top = 0;
    let element: HTMLElement | null = item.element;
    while (element && element !== list) {
      left += element.offsetLeft;
      top += element.offsetTop;
      element = element.offsetParent as HTMLElement | null;
    }
    const last = this.box();
    const box: IndicatorBox = {
      top,
      left,
      right: list.offsetWidth - left - width,
      bottom: list.offsetHeight - top - height,
    };
    if (
      last &&
      last.top === box.top &&
      last.left === box.left &&
      last.right === box.right &&
      last.bottom === box.bottom
    ) {
      return;
    }
    // It only slides between two items, not when the bar changes its size.
    const slides = last !== null && previous !== null && previous !== item;
    this.motion.set(
      !slides ? 'none' : box.left < last.left ? 'back' : 'forward',
    );
    this.box.set(box);
  }
}

/**
 * Link or button of an `n-navbar`. Use it on an `a` with `routerLink` or `href`:
 * the navbar marks it as current when the URL is its address or is below it.
 */
@Component({
  selector: 'a[n-navbar-item], button[n-navbar-item]',
  standalone: true,
  imports: [NBadge, NIcon],
  host: {
    class: 'n-navbar-item',
    '[class.n-navbar-item--active]': 'current()',
    '[class.n-navbar-item--still]': 'current() && !navbar?.measured()',
    '[class.n-navbar-item--pill]': `navbar?.variant() === 'pill'`,
    '[class.n-navbar-item--collapsible]': 'navbar?.collapsible()',
    '[attr.aria-current]': 'ariaCurrent()',
    '(click)': 'handleClick()',
  },
  template: `
    @if (icon()) {
      <n-icon [name]="icon() ?? ''" size="sm" />
    }
    <span class="n-navbar-item__label"><ng-content /></span>
    @if (badge()) {
      <n-badge size="sm" variant="primary">{{ badge() }}</n-badge>
    }
  `,
  styles: [
    `
      :host {
        position: relative;
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: var(--n-space-2);
        box-sizing: border-box;
        min-height: var(--n-touch-target, 36px);
        margin: 0;
        padding: 0 var(--n-space-3);
        border: 0;
        background: transparent;
        color: var(--n-text-2);
        font-family: inherit;
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-medium);
        line-height: 1.4;
        text-align: start;
        text-decoration: none;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--n-transition-fast),
          color var(--n-transition-base);
        -webkit-tap-highlight-color: transparent;
      }

      :host(.n-navbar-item--pill) {
        border-radius: var(--n-radius-full);
      }

      @media (hover: hover) {
        :host(:hover:not(:disabled)) {
          color: var(--n-text-1);
        }

        :host(
          .n-navbar-item--pill:hover:not(:disabled, .n-navbar-item--active)
        ) {
          background: rgb(var(--n-ink) / 0.05);
        }
      }

      :host(.n-navbar-item--active) {
        color: var(--n-text-1);
      }

      :host(.n-navbar-item--active.n-navbar-item--pill) {
        color: var(--n-color-primary-bright);
      }

      /* Before the browser measures the indicator, the link draws it. */
      :host(.n-navbar-item--still)::before {
        position: absolute;
        inset: auto var(--n-space-3) 0;
        height: 2px;
        border-radius: 2px 2px 0 0;
        background: var(--n-gradient-primary-secondary);
        content: '';
      }

      :host(.n-navbar-item--still.n-navbar-item--pill)::before {
        inset: 0;
        z-index: -1;
        height: auto;
        border-radius: inherit;
        background: color-mix(in srgb, var(--n-color-primary) 16%, transparent);
      }

      :host(:focus-visible) {
        border-radius: var(--n-radius-sm);
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      :host(.n-navbar-item--pill:focus-visible) {
        border-radius: var(--n-radius-full);
      }

      :host(:disabled) {
        cursor: not-allowed;
        opacity: 0.52;
      }

      @container n-navbar (max-width: 640px) {
        :host(.n-navbar-item--collapsible) {
          min-height: var(--n-touch-target, 44px);
          font-size: var(--n-font-size-15);
        }

        :host(.n-navbar-item--collapsible) .n-navbar-item__label {
          flex: 1;
        }

        :host(.n-navbar-item--collapsible.n-navbar-item--pill) {
          border-radius: var(--n-radius-md);
        }

        :host(.n-navbar-item--collapsible.n-navbar-item--still)::before {
          content: none;
        }
      }

      @media (forced-colors: active) {
        :host(.n-navbar-item--still)::before {
          content: none;
        }
      }
    `,
  ],
})
export class NNavbarItem implements AfterViewChecked {
  /** Icon name shown before the text. */
  readonly icon = input<string | undefined>(undefined);
  /** Text of a badge after the text. */
  readonly badge = input<string | undefined>(undefined);
  /** Matches only its own page, and not the pages below it. */
  readonly exact = input(false, { transform: booleanAttribute });
  /**
   * Chooses by hand if this is the current item, for buttons and other cases
   * without a URL. Leave it out to follow the URL.
   */
  readonly active = input<boolean | undefined, unknown>(undefined, {
    transform: (value: unknown) =>
      value === undefined ? undefined : booleanAttribute(value),
  });

  /** @internal */
  readonly navbar = inject(NNavbar, { optional: true });
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal Address of the link, also when `routerLink` writes it. */
  readonly href = signal<string | null>(null);
  protected readonly current = computed(
    () => this.navbar?.current()?.item === this,
  );
  protected readonly ariaCurrent = computed(() =>
    !this.current() ? null : this.navbar?.current()?.page ? 'page' : 'true',
  );

  /** `routerLink` has already written the attribute at this point. */
  ngAfterViewChecked(): void {
    this.href.set(this.element.getAttribute('href'));
  }

  protected handleClick(): void {
    if (this.href() !== null) {
      this.navbar?.closeMenu();
    }
  }
}
