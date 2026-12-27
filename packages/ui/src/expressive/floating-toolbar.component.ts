import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { isRtl } from '../overlay/direction.js';

export type NFloatingToolbarOrientation = 'horizontal' | 'vertical';
export type NFloatingToolbarTone = 'surface' | 'vibrant';

const CONTROLS =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';

/** Controls that use the arrow keys, so the toolbar cannot take them. */
const USES_ARROWS =
  'select, textarea, [contenteditable="true"], input:not([type="button"], [type="checkbox"], [type="submit"]), [role="slider"], [role="radio"], [role="tab"], [role="combobox"]';

/**
 * Round bar with the actions for the content next to it. It is one tab stop,
 * and the arrow keys move between its actions.
 */
@Component({
  selector: 'n-floating-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'toolbar',
    class: 'n-floating-toolbar-host',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-orientation]': 'orientation()',
    '[class.n-floating-toolbar-host--vertical]': 'orientation() === "vertical"',
    '[class.n-floating-toolbar-host--vibrant]': 'tone() === "vibrant"',
    '[class.n-floating-toolbar-host--sticky]': 'sticky()',
    '(focusin)': 'updateTabStop()',
    '(keydown)': 'onKeydown($event)',
  },
  template: `<ng-content />`,
  styles: [
    `
      :host {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2, 8px);
        max-width: 100%;
        padding: 6px;
        border: 1px solid var(--n-border-2, rgba(255, 255, 255, 0.14));
        border-radius: 32px;
        background: color-mix(in srgb, var(--n-surface-2, #141426) 92%, transparent);
        box-shadow: var(--n-elevation-4, 0 16px 40px rgba(0, 0, 0, 0.55));
        backdrop-filter: blur(16px);
        /* A bar that does not fit scrolls, instead of making the page wider. */
        overflow-x: auto;
        scrollbar-width: none;
      }

      :host(.n-floating-toolbar-host--vertical) {
        flex-direction: column;
        overflow: visible;
      }

      :host(.n-floating-toolbar-host--vibrant) {
        border-color: color-mix(in srgb, var(--n-color-primary, #4285f4) 44%, transparent);
        background: color-mix(
          in srgb,
          var(--n-color-primary, #4285f4) 18%,
          var(--n-surface-2, #141426)
        );
        box-shadow:
          var(--n-elevation-4, 0 16px 40px rgba(0, 0, 0, 0.55)),
          var(--n-glow-primary-sm, 0 0 18px rgba(66, 133, 244, 0.32));
      }

      :host(.n-floating-toolbar-host--sticky) {
        position: sticky;
        bottom: max(var(--n-space-4, 16px), env(safe-area-inset-bottom));
        z-index: var(--n-z-sticky, 200);
      }
    `,
  ],
})
export class NFloatingToolbar {
  /** Direction of the actions. */
  readonly orientation = input<NFloatingToolbarOrientation>('horizontal');
  /** Neutral surface, or a surface with the primary color. */
  readonly tone = input<NFloatingToolbarTone>('surface');
  /** Keeps the bar at the bottom of the screen while its container is in view. */
  readonly sticky = input(false, { transform: booleanAttribute });
  /** Accessible name of the bar. */
  readonly ariaLabel = input<string | null>(null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Controls whose `tabindex` the toolbar wrote. */
  private readonly managed = new WeakSet<HTMLElement>();
  private tabStop: HTMLElement | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // The actions belong to the app, which can add, remove or disable them.
      const observer = new MutationObserver(() => this.updateTabStop());
      observer.observe(this.host, {
        attributeFilter: ['disabled'],
        childList: true,
        subtree: true,
      });
      destroyRef.onDestroy(() => observer.disconnect());
      this.updateTabStop();
    });
  }

  protected updateTabStop(): void {
    const controls = this.controls();
    const focused = controls.find((control) => control === this.host.ownerDocument.activeElement);
    const previous = controls.find((control) => control === this.tabStop);
    this.tabStop = focused ?? previous ?? controls[0] ?? null;

    // With a text field or a slider inside, every control stays a tab stop.
    const several = controls.some((control) => control.matches(USES_ARROWS));
    for (const control of controls) {
      const reachable = several || control === this.tabStop;
      if (this.managed.has(control) || !reachable) {
        control.tabIndex = reachable ? 0 : -1;
        this.managed.add(control);
      }
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey ||
      target.matches(USES_ARROWS)
    ) {
      return;
    }

    const controls = this.controls().filter(
      (control) => control.getClientRects().length > 0,
    );
    const index = controls.indexOf(target);
    if (index === -1) {
      return;
    }

    const last = controls.length - 1;
    const [previousKey, nextKey] = this.arrowKeys();
    let next: number;
    switch (event.key) {
      case previousKey:
        next = index === 0 ? last : index - 1;
        break;
      case nextKey:
        next = index === last ? 0 : index + 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    controls[next].focus();
    // The browser leaves an action where it is if a part of it is in view.
    controls[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  private arrowKeys(): [string, string] {
    if (this.orientation() === 'vertical') {
      return ['ArrowUp', 'ArrowDown'];
    }
    return isRtl(this.host)
      ? ['ArrowRight', 'ArrowLeft']
      : ['ArrowLeft', 'ArrowRight'];
  }

  /** The enabled controls. Skips the ones that the app took out of the tab order. */
  private controls(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>(CONTROLS)).filter(
      (control) =>
        !control.matches(':disabled') &&
        (control.tabIndex >= 0 || this.managed.has(control)),
    );
  }
}
