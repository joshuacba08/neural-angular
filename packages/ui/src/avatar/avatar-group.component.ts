import {
  Component,
  computed,
  contentChildren,
  effect,
  input,
  numberAttribute,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NAvatar } from './avatar.component.js';

/** Stacks several `n-avatar` elements so they overlap. */
@Component({
  selector: 'n-avatar-group',
  standalone: true,
  imports: [NAvatar],
  template: `
    <div
      class="n-avatar-group"
      role="group"
      [class.n-avatar-group--limited]="max() > 0"
      [attr.aria-label]="ariaLabel() || null"
    >
      <ng-content />
      @if (hiddenCount() > 0) {
        <n-avatar
          class="n-avatar-group__more"
          variant="surface"
          [size]="avatars()[0].size()"
          [alt]="t.moreCount(hiddenCount())"
          [title]="hiddenNames()"
          >+{{ hiddenCount() }}</n-avatar
        >
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }

      .n-avatar-group {
        display: flex;
        flex-direction: row-reverse;
        align-items: center;
      }

      .n-avatar-group > :not(:first-child) {
        margin-inline-end: -10px;
      }

      /* With a limit the avatars go in reading order and the count goes last. */
      .n-avatar-group--limited {
        flex-direction: row;
      }

      .n-avatar-group--limited > :not(:first-child) {
        margin-inline-end: 0;
        margin-inline-start: -7px;
      }
    `,
  ],
})
export class NAvatarGroup {
  protected readonly t = injectNeuralMessages();
  /**
   * Avatars to show before a "+N" with the rest. Also puts them in reading
   * reading order. `0` shows all of them, the last one first.
   */
  readonly max = input(0, { transform: numberAttribute });
  /** Accessible name of the group, such as the team it shows. */
  readonly ariaLabel = input('');

  protected readonly avatars = contentChildren(NAvatar);
  private readonly hiddenAvatars = computed(() =>
    this.max() > 0 ? this.avatars().slice(this.max()) : [],
  );
  protected readonly hiddenCount = computed(() => this.hiddenAvatars().length);
  protected readonly hiddenNames = computed(() =>
    this.hiddenAvatars()
      .map((avatar) => avatar.alt() || avatar.name())
      .filter(Boolean)
      .join(', '),
  );

  constructor() {
    effect(() => {
      const hidden = new Set(this.hiddenAvatars());
      for (const avatar of this.avatars()) {
        avatar.overflowed.set(hidden.has(avatar));
      }
    });
  }
}
