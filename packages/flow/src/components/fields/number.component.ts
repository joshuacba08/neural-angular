import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

/** A whole number that people write, or change with the up and down arrows. */
@Component({
  selector: 'n-flow-number',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nf-number' },
  template: `
    <label>
      @if (short()) {
        <span aria-hidden="true">{{ short() }}</span>
      }
      <input
        #text
        class="nf-field__input"
        inputmode="numeric"
        autocomplete="off"
        [attr.aria-label]="label()"
        [placeholder]="value() === null ? '–' : ''"
        [value]="value() ?? ''"
        (input)="onText(text.value)"
        (keydown)="onKeyDown($event, text.value)"
        (blur)="text.value = '' + (value() ?? '')"
      />
    </label>
  `,
})
export class FlowNumberComponent {
  readonly label = input.required<string>();
  /** One letter next to the number. */
  readonly short = input('');
  readonly value = input<number | null>(null);
  readonly min = input(Number.NEGATIVE_INFINITY);
  // Not `change`: the event of the field with that name also gets to this element.
  readonly pick = output<number>();

  protected onText(text: string): void {
    const number = Number(text.trim().replace(',', '.'));
    // Less than the smallest one is a number that is not complete yet.
    if (text.trim() && Number.isFinite(number) && number >= this.min()) {
      this.pick.emit(Math.round(number));
    }
  }

  protected onKeyDown(event: KeyboardEvent, text: string): void {
    const sign = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    const number = Number(text);
    if (!sign || !text || !Number.isFinite(number)) {
      return;
    }
    event.preventDefault();
    this.pick.emit(
      Math.max(this.min(), Math.round(number) + sign * (event.shiftKey ? 10 : 1)),
    );
  }
}
