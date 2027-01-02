import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { FlowChoiceComponent, type FlowChoice } from './choice.component.js';

/** Samples that can be told apart in a light and in a dark theme. */
const COLORS = {
  blue: '#659bff',
  teal: '#14b8a6',
  green: '#22a06b',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
  purple: '#a855f7',
  gray: '#64748b',
} as const;

export type FlowColorName = keyof typeof COLORS;

/** A color of the samples, or any other as six hexadecimal digits. */
@Component({
  selector: 'n-flow-color',
  standalone: true,
  imports: [FlowChoiceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-color' },
  template: `
    <n-flow-choice
      [label]="label()"
      [options]="options()"
      [value]="value() ?? 'none'"
      (choose)="pick.emit($event === 'none' ? null : $event)"
    />
    <input
      #text
      class="nf-field__input nf-color__text"
      autocomplete="off"
      spellcheck="false"
      maxlength="7"
      placeholder="#"
      [attr.aria-label]="label() + ', ' + t.hexColor"
      [value]="value() ?? ''"
      (input)="onText(text.value)"
      (blur)="text.value = value() ?? ''"
    />
  `,
})
export class FlowColorComponent {
  protected readonly t = injectNFlowMessages();
  readonly label = input.required<string>();
  readonly value = input<string | null | undefined>(null);
  /** Adds a sample that takes the color away. */
  readonly clearable = input(false);
  // Not `change`: the event of the field with that name also gets to this element.
  readonly pick = output<string | null>();

  protected readonly options = computed<readonly FlowChoice[]>(() => [
    ...(this.clearable()
      ? [
          {
            value: 'none',
            label: this.t.themeColor,
            icon: {
              viewBox: '0 0 16 16',
              paths: [{ d: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M3.5 12.5l9-9' }],
            },
          },
        ]
      : []),
    ...(Object.keys(COLORS) as FlowColorName[]).map((name) => ({
      value: COLORS[name],
      label: this.t.colors[name],
      color: COLORS[name],
    })),
  ]);

  protected onText(text: string): void {
    const color = text.trim().replace(/^#?/, '#').toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(color)) {
      this.pick.emit(color);
    }
  }
}
