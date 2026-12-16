import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  InjectionToken,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NBadge } from '../badge/badge.component.js';
import { NIcon } from '../icon/icon.component.js';
import type { NTabsSize, NTabsVariant } from './tabs.types.js';

interface NTabsContext {
  value(): string;
  activeValue(): string | null;
  formDisabled(): boolean;
  size(): NTabsSize;
  variant(): NTabsVariant;
  select(value: string): void;
}

const N_TABS_CONTEXT = new InjectionToken<NTabsContext>('N_TABS_CONTEXT');

/**
 * Set of `n-tab-item` elements that switch between views. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-tabs',
  standalone: true,
  providers: [
    { provide: N_TABS_CONTEXT, useExisting: forwardRef(() => NTabs) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NTabs), multi: true },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-tabs"
      [class.n-tabs--pill]="variant() === 'pill'"
      [class.n-tabs--sm]="size() === 'sm'"
      role="tablist"
      [attr.aria-disabled]="formDisabled()"
    >
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: var(--n-space-1);
        border-bottom: 1px solid var(--n-border-1);
      }

      .n-tabs--pill {
        gap: var(--n-space-2);
        padding: var(--n-space-1);
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: color-mix(in srgb, var(--n-surface-2) 84%, transparent);
      }
    `,
  ],
})
export class NTabs implements NTabsContext, ControlValueAccessor {
  /** Selected tab key (or bound via formControlName). */
  readonly value = input('');
  /** Bottom indicator underline or floating pill bar. */
  readonly variant = input<NTabsVariant>('line');
  /** Height of the tabs. */
  readonly size = input<NTabsSize>('md');
  /** Emitted when the user activates a tab item. */
  readonly valueChange = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formValue = signal<string | null | undefined>(undefined);
  private readonly disabledByForm = signal(false);
  readonly formDisabled = this.disabledByForm.asReadonly();
  readonly activeValue = computed(() => {
    const value = this.formValue();
    return value === undefined ? this.value() : value;
  });
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.formValue.set(typeof value === 'string' ? value : null);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.disabledByForm.set(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  select(value: string): void {
    if (this.formDisabled()) {
      return;
    }
    const current = this.formValue();
    if (current !== undefined && current !== value) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.valueChange.emit(value);
  }
}

/** One tab of an `n-tabs`. */
@Component({
  selector: 'n-tab-item',
  standalone: true,
  imports: [NBadge, NIcon],
  template: `
    <button
      type="button"
      class="n-tab-item"
      [class.n-tab-item--selected]="selected()"
      [class.n-tab-item--pill]="tabs?.variant() === 'pill'"
      [class.n-tab-item--sm]="tabs?.size() === 'sm'"
      role="tab"
      [disabled]="disabled() || tabs?.formDisabled() === true"
      [attr.aria-selected]="selected()"
      (click)="handleClick()"
    >
      @if (icon()) {
        <n-icon [name]="icon() ?? ''" size="sm" />
      }
      <span>{{ label() || value() }}</span>
      @if (badge()) {
        <n-badge size="sm" variant="primary">{{ badge() }}</n-badge>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }

      .n-tab-item {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        min-height: var(--n-touch-target, 40px);
        padding: 0 var(--n-space-3);
        border: 0;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: var(--n-text-2);
        font: inherit;
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-semibold);
        cursor: pointer;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          color var(--n-transition-fast);
      }

      .n-tab-item--sm {
        min-height: 34px;
        font-size: var(--n-font-size-13);
      }

      .n-tab-item--pill {
        border: 1px solid transparent;
        border-radius: var(--n-radius-full);
      }

      .n-tab-item--selected {
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-tab-item:hover:not(:disabled) {
          color: var(--n-text-1);
        }
      }

      .n-tab-item--selected {
        border-color: var(--n-color-primary-bright);
      }

      .n-tab-item--pill.n-tab-item--selected {
        background: var(--n-gradient-primary-secondary);
        color: #fff;
      }

      .n-tab-item:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-tab-item:disabled {
        cursor: not-allowed;
        opacity: 0.52;
      }
    `,
  ],
})
export class NTabItem {
  readonly tabs = inject(N_TABS_CONTEXT, { optional: true });

  /** Identifies the tab. */
  readonly value = input.required<string>();
  /** Text of the tab. Defaults to `value`. */
  readonly label = input<string | undefined>(undefined);
  /** Icon name shown before the label. */
  readonly icon = input<string | undefined>(undefined);
  /** Text of a badge after the label. */
  readonly badge = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });

  selected(): boolean {
    return this.tabs?.activeValue() === this.value();
  }

  handleClick(): void {
    if (!this.disabled()) {
      this.tabs?.select(this.value());
    }
  }
}

/** Content of a tab, shown while its tab is active. */
@Component({
  selector: 'n-tab-panel',
  standalone: true,
  template: `
    @if (active()) {
      <div class="n-tab-panel" role="tabpanel">
        <ng-content />
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-tab-panel {
        padding-top: var(--n-space-4);
        animation: n-fade-in 180ms var(--n-ease-decelerate) both;
      }
    `,
  ],
})
export class NTabPanel {
  readonly tabs = inject(N_TABS_CONTEXT, { optional: true });
  /** Value of the tab that this panel belongs to. */
  readonly value = input.required<string>();
  /** Value of the active tab. Set it when the panel is outside `n-tabs`. */
  readonly activeValue = input<string | null | undefined>(undefined);

  active(): boolean {
    const explicit = this.activeValue();
    if (explicit !== undefined) {
      return explicit === this.value();
    }
    return this.tabs?.activeValue() === this.value();
  }
}
