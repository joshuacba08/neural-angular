import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';

import { FlowIconComponent, type FlowIcon } from './icon.component.js';

export interface FlowChoice {
  readonly value: string;
  readonly label: string;
  readonly icon?: FlowIcon;
  /** Color of a sample that takes the place of the text. */
  readonly color?: string;
}

/** One value of a few, all of them in sight. The arrows go from one to another. */
@Component({
  selector: 'n-flow-choice',
  standalone: true,
  imports: [FlowIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-choice',
    role: 'radiogroup',
    '[attr.aria-label]': 'label()',
    '(keydown)': 'onKeyDown($event)',
  },
  template: `
    @for (option of options(); track option.value; let i = $index) {
      <button
        type="button"
        role="radio"
        class="nf-choice__item"
        [class.nf-choice__item--icon]="option.icon"
        [class.nf-choice__item--color]="option.color"
        [style.--nf-sample]="option.color"
        [attr.aria-checked]="option.value === value()"
        [attr.aria-label]="option.icon || option.color ? option.label : null"
        [title]="option.icon || option.color ? option.label : ''"
        [tabindex]="i === stop() ? 0 : -1"
        (click)="choose.emit(option.value)"
      >
        @if (option.icon; as icon) {
          <n-flow-icon [icon]="icon" />
        } @else if (!option.color) {
          {{ option.label }}
        }
      </button>
    }
  `,
})
export class FlowChoiceComponent {
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly label = input.required<string>();
  readonly options = input.required<readonly FlowChoice[]>();
  /** It is `null` when there is nothing chosen, or there are several values. */
  readonly value = input<string | null>(null);
  readonly choose = output<string>();

  protected readonly stop = computed(() =>
    Math.max(
      0,
      this.options().findIndex((option) => option.value === this.value()),
    ),
  );

  protected onKeyDown(event: KeyboardEvent): void {
    const buttons = [
      ...this.host.querySelectorAll<HTMLElement>('[role="radio"]'),
    ];
    const index = buttons.indexOf(event.target as HTMLElement);
    const next = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (index < 0 || next === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const at = (next + buttons.length) % buttons.length;
    buttons[at].focus();
    this.choose.emit(this.options()[at].value);
  }
}
