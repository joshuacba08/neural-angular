import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import type {
  NFlowNode,
  NFlowPanelPosition,
  NFlowSearchMatch,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { injectNFlow } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';

/**
 * Finds nodes and connections by their texts, and goes through them. It opens
 * with Ctrl or Cmd plus F, from the menu of the canvas, or with `openSearch()`.
 */
@Component({
  selector: 'n-flow-search',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"nf-search nf-panel nf-panel--" + position()',
    '[hidden]': '!store.searchOpen()',
    role: 'search',
    '[attr.aria-label]': 't.searchDiagram',
    'data-nf-nodrag': 'true',
    '(pointerdown)': '$event.stopPropagation()',
    '(keydown)': 'onKeyDown($event)',
  },
  template: `
    @if (store.searchOpen()) {
      <input
        #field
        class="nf-field__input"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="search"
        [attr.aria-label]="t.searchDiagram"
        [placeholder]="t.searchDiagram"
        (input)="onText(field.value)"
      />
      <span class="nf-search__count" aria-hidden="true">{{ count() }}</span>
      <span class="nf-sr-only" role="status">{{ status() }}</span>
      <button
        type="button"
        [attr.aria-label]="t.previousMatch"
        [title]="t.previousMatch"
        [attr.aria-disabled]="store.searchMatches().length === 0"
        (click)="store.goToMatch(-1)"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 10 8 5.5 12.5 10" /></svg>
      </button>
      <button
        type="button"
        [attr.aria-label]="t.nextMatch"
        [title]="t.nextMatch"
        [attr.aria-disabled]="store.searchMatches().length === 0"
        (click)="store.goToMatch(1)"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
      </button>
      <button type="button" [attr.aria-label]="t.closeSearch" [title]="t.closeSearch" (click)="close()">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      </button>
    }
  `,
})
export class NFlowSearchComponent {
  protected readonly store = injectNFlow();
  protected readonly t = injectNFlowMessages();
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  /** Place inside the canvas. */
  readonly position = input<NFlowPanelPosition>('top-center');
  /** Gives the texts of a node to look in, instead of its name and its data. */
  readonly getNodeText = input<((node: NFlowNode) => string) | undefined>(
    undefined,
  );

  private readonly index = computed(() => {
    const current = this.store.currentMatch();
    return current ? this.store.searchMatches().indexOf(current) + 1 : 0;
  });

  protected readonly count = computed(() =>
    this.store.searchQuery()
      ? `${this.index()}/${this.store.searchMatches().length}`
      : '',
  );

  protected readonly status = computed(() => {
    const total = this.store.searchMatches().length;
    const current = this.store.currentMatch();
    if (!this.store.searchQuery()) {
      return '';
    }
    return total === 0 || !current
      ? this.t.noMatches
      : this.t.match(this.nameOf(current), this.index(), total);
  });

  constructor() {
    inject(DestroyRef).onDestroy(this.store.registerSearch());
    afterRenderEffect(() => this.field()?.nativeElement.focus({ preventScroll: true }));
  }

  private nameOf({ kind, id }: NFlowSearchMatch): string {
    const edge =
      kind === 'edge' && untracked(this.store.edges).find((e) => e.id === id);
    return edge ? this.store.edgeLabel(edge) : this.store.nodeLabel(id);
  }

  protected onText(text: string): void {
    this.store.search(text, this.getNodeText());
    if (!this.store.currentMatch()) {
      this.store.goToMatch(1);
    }
  }

  protected close(): void {
    this.store.closeSearch();
    focusCanvas(this.host);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.isComposing) {
      return;
    }
    const isField = event.target === this.field()?.nativeElement;
    const isFind =
      event.key.toLowerCase() === 'f' && (event.ctrlKey || event.metaKey);
    if (event.key === 'Escape') {
      this.close();
    } else if (isFind) {
      this.field()?.nativeElement.select();
    } else if (isField && event.key === 'Enter') {
      this.store.goToMatch(event.shiftKey ? -1 : 1);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
}
