import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import type {
  NFlowLayer,
  NFlowPanelPosition,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusClicked } from '../../utils/focus.js';
import { FlowIconComponent, type FlowIcon } from '../fields/icon.component.js';

const icon = (d: string): FlowIcon => ({ viewBox: '0 0 16 16', paths: [{ d }] });

const ICONS = {
  add: icon('M8 3v10M3 8h10'),
  shown: icon('M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4'),
  hidden: icon('M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8M3 13.5l10-11'),
  locked: icon('M3.5 7.5h9v6h-9ZM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5'),
  unlocked: icon('M3.5 7.5h9v6h-9ZM5.5 7.5V4.5a2.5 2.5 0 0 1 4.8-1'),
  rename: icon('M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3 3 13M9 4.7 11.3 7'),
  up: icon('M8 13V3M4 7l4-4 4 4'),
  down: icon('M8 3v10M4 9l4 4 4-4'),
  take: icon('M8 2v7M5 6.5 8 9.5l3-3M3 9v4h10V9'),
  remove: icon('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5'),
};

/**
 * Layers of the canvas, the front one first. People choose the one of the new
 * nodes, show, hide, lock, name and order them, and move the selection to one.
 */
@Component({
  selector: 'n-flow-layers',
  standalone: true,
  imports: [FlowIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      '"nf-palette nf-layers" + (flow() ? "" : " nf-panel nf-panel--" + position())',
    '[class.nf-palette--closed]': 'collapsed()',
    role: 'region',
    '[attr.aria-label]': 't.layers',
    'data-nf-nodrag': 'true',
    '(click)': 'focusClicked($event)',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `
    <div class="nf-palette__head">
      <button
        type="button"
        class="nf-palette__toggle"
        [attr.aria-expanded]="!collapsed()"
        (click)="collapsed.set(!collapsed())"
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M3.5 6 8 10.5 12.5 6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        {{ t.layers }}
      </button>
      @if (!collapsed() && store().interactive()) {
        <button type="button" class="nf-palette__draw" [attr.aria-label]="t.addLayer" [title]="t.addLayer" (click)="add()">
          <n-flow-icon [icon]="icons.add" />
        </button>
      }
    </div>
    @if (!collapsed()) {
      <ul class="nf-layers__list">
        @for (layer of rows(); track layer.id) {
          @let shown = layer.visible !== false;
          @let current = layer.id === picked();
          <li class="nf-layers__row" [class.nf-layers__row--current]="current" [class.nf-layers__row--hidden]="!shown">
            <div class="nf-layers__line">
              @if (renaming() && current) {
                <input
                  #name
                  class="nf-field__input"
                  autocomplete="off"
                  [attr.aria-label]="t.layerName"
                  [value]="layer.label"
                  (keydown)="onNameKeyDown($event, name.value)"
                  (blur)="rename(name.value)"
                />
              } @else {
                <button
                  type="button"
                  class="nf-layers__name"
                  [attr.data-layer]="layer.id"
                  [attr.aria-pressed]="current"
                  (click)="pick(layer)"
                  (dblclick)="startRename()"
                  (keydown)="onRowKeyDown($event, layer)"
                >
                  <span>{{ layer.label }}</span>
                  <small>{{ counts().get(layer.id) ?? 0 }}<span class="nf-sr-only"> {{ t.elements }}</span></small>
                </button>
              }
              <button
                type="button"
                class="nf-layers__button"
                [attr.aria-pressed]="shown"
                [attr.aria-label]="t.showLayer(layer.label)"
                [title]="t.showLayer(layer.label)"
                (click)="store().updateLayer(layer.id, { visible: !shown })"
              >
                <n-flow-icon [icon]="shown ? icons.shown : icons.hidden" />
              </button>
              <button
                type="button"
                class="nf-layers__button"
                [attr.aria-pressed]="!!layer.locked"
                [attr.aria-label]="t.lockLayer(layer.label)"
                [title]="t.lockLayer(layer.label)"
                [disabled]="!store().interactive()"
                (click)="store().updateLayer(layer.id, { locked: !layer.locked })"
              >
                <n-flow-icon [icon]="layer.locked ? icons.locked : icons.unlocked" />
              </button>
            </div>
            @if (current && store().interactive()) {
              <div class="nf-layers__tools" role="group" [attr.aria-label]="layer.label">
                <button type="button" class="nf-layers__button" [attr.aria-label]="t.moveSelectionHere" [title]="t.moveSelectionHere" [attr.aria-disabled]="!store().canMoveToLayer(layer.id)" (click)="store().moveSelectedToLayer(layer.id)">
                  <n-flow-icon [icon]="icons.take" />
                </button>
                <button type="button" class="nf-layers__button" [attr.aria-label]="t.rename" [title]="t.rename" (click)="startRename()">
                  <n-flow-icon [icon]="icons.rename" />
                </button>
                <button type="button" class="nf-layers__button" [attr.aria-label]="t.bringLayerForward" [title]="t.bringLayerForward" [attr.aria-disabled]="$first" (click)="store().moveLayer(layer.id, 1)">
                  <n-flow-icon [icon]="icons.up" />
                </button>
                <button type="button" class="nf-layers__button" [attr.aria-label]="t.sendLayerBackward" [title]="t.sendLayerBackward" [attr.aria-disabled]="$last" (click)="store().moveLayer(layer.id, -1)">
                  <n-flow-icon [icon]="icons.down" />
                </button>
                <button type="button" class="nf-layers__button" [attr.aria-label]="t.deleteLayer" [title]="t.deleteLayer" (click)="remove(layer.id)">
                  <n-flow-icon [icon]="icons.remove" />
                </button>
              </div>
            }
          </li>
        }
        <li class="nf-layers__row" [class.nf-layers__row--current]="!picked()">
          <div class="nf-layers__line">
            <button type="button" class="nf-layers__name" data-layer="" [attr.aria-pressed]="!picked()" (click)="pick(null)">
              <span>{{ t.baseLayer }}</span>
              <small>{{ counts().get('') ?? 0 }}<span class="nf-sr-only"> {{ t.elements }}</span></small>
            </button>
          </div>
        </li>
      </ul>
      <p class="nf-palette__hint">{{ t.newNodesIn(store().activeLayer()?.label ?? t.baseLayer) }}</p>
    }
  `,
})
export class NFlowLayersComponent {
  protected readonly t = injectNFlowMessages();
  private readonly ownStore = inject(NFlowStore, { optional: true });
  private readonly injector = inject(Injector);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Place inside the canvas. */
  readonly position = input<NFlowPanelPosition>('top-right');
  /** Whether only the title is in sight. */
  readonly collapsed = model(false);
  /** Flow with the layers, when the panel is out of it: `<n-flow #flow>`. */
  readonly flow = input<{ readonly store: NFlowStore } | undefined>(undefined);

  protected readonly store = computed(() => {
    const store = this.flow()?.store ?? this.ownStore;
    if (!store) {
      throw new Error(
        'Put <n-flow-layers> inside <n-flow>, or give it the flow: <n-flow-layers [flow]="flow" />.',
      );
    }
    return store;
  });

  protected readonly icons = ICONS;
  protected readonly focusClicked = focusClicked;
  protected readonly renaming = signal(false);
  private readonly pickedId = signal<string | null>(null);

  protected readonly rows = computed(() => [...this.store().layers()].reverse());

  protected readonly picked = computed(() => {
    const id = this.pickedId();
    return this.rows().some((layer) => layer.id === id) ? id : null;
  });

  /** How many nodes each layer has. The ones in no layer are in `''`. */
  protected readonly counts = computed(() => {
    const store = this.store();
    const layers = store.nodeLayers();
    const counts = new Map<string, number>();
    for (const node of store.nodes()) {
      const id = layers.get(node.id)?.id ?? '';
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  });

  protected pick(layer: NFlowLayer | null): void {
    this.pickedId.set(layer?.id ?? null);
    this.store().setActiveLayer(layer?.id ?? null);
  }

  protected add(): void {
    this.pickedId.set(this.store().addLayer().id);
    this.startRename();
  }

  protected remove(id: string): void {
    const ids = this.rows().map((layer) => layer.id);
    const index = ids.indexOf(id);
    this.store().removeLayer(id);
    const next = ids[index + 1] ?? ids[index - 1] ?? null;
    this.pick(this.rows().find((layer) => layer.id === next) ?? null);
    this.focusPicked();
  }

  protected startRename(): void {
    if (this.picked() && this.store().interactive()) {
      this.renaming.set(true);
      this.afterRender(() => this.host.querySelector('input')?.select());
    }
  }

  protected rename(text: string): void {
    const id = this.picked();
    if (!this.renaming()) {
      return;
    }
    this.renaming.set(false);
    if (id && text.trim()) {
      this.store().updateLayer(id, { label: text.trim() });
    }
  }

  protected onNameKeyDown(event: KeyboardEvent, text: string): void {
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Enter') {
      this.rename(text);
    } else {
      this.renaming.set(false);
    }
    this.focusPicked();
  }

  protected onRowKeyDown(event: KeyboardEvent, layer: NFlowLayer): void {
    const editable = this.store().interactive();
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key] as 1 | -1 | undefined;
    if (event.key === 'F2' && editable) {
      this.pick(layer);
      this.startRename();
    } else if (event.key === 'Delete' && editable) {
      this.remove(layer.id);
    } else if (step && event.altKey && editable) {
      this.pick(layer);
      this.store().moveLayer(layer.id, step);
      this.focusPicked();
    } else if (step) {
      const names = [...this.host.querySelectorAll<HTMLElement>('[data-layer]')];
      names[names.indexOf(event.currentTarget as HTMLElement) - step]?.focus();
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  private focusPicked(): void {
    const id = this.picked() ?? '';
    this.afterRender(() =>
      [...this.host.querySelectorAll<HTMLElement>('[data-layer]')]
        .find((element) => element.dataset['layer'] === id)
        ?.focus(),
    );
  }

  private afterRender(action: () => void): void {
    afterNextRender(action, { injector: this.injector });
  }
}
