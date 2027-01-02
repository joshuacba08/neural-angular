import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  getNodeDimensions,
  getShapeDefinition,
  getShapeGeometry,
  type NFlowNodeAppearance,
} from '@neuralangular/angular-flow/core';
import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { injectNFlowNode } from '../../tokens.js';
import { FlowChoiceComponent, type FlowChoice } from '../fields/choice.component.js';
import { FlowColorComponent } from '../fields/color.component.js';
import { FlowIconComponent, createShapeIcon } from '../fields/icon.component.js';
import { getAllShapes, getShapeLabel } from '../palette/palette.component.js';
import { NFlowHandleComponent } from '../handle/handle.component.js';
import { NFlowNodeToolbarComponent } from '../node-toolbar/node-toolbar.component.js';
import { NFlowNodeResizerComponent } from '../node-resizer/node-resizer.component.js';

export interface NFlowShapeNodeData extends Record<string, unknown> {
  title?: string;
  badge?: string;
  media?: {
    kind: 'avatar' | 'thumbnail';
    src: string;
    alt: string;
    fallback?: string;
  };
}

/** Editable shape with named ports, optional media and projected Angular actions. */
@Component({
  selector: 'n-flow-shape-node',
  standalone: true,
  imports: [
    FlowChoiceComponent,
    FlowColorComponent,
    FlowIconComponent,
    NFlowHandleComponent,
    NFlowNodeToolbarComponent,
    NFlowNodeResizerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width.px]': 'size().width',
    '[style.height.px]': 'size().height',
    '[style.--accent]': 'geometry().color',
    '[style.--fill]': 'geometry().fill',
    '[style.--text]': 'geometry().textColor',
    '[attr.data-shape]': 'geometry().shape',
  },
  template: `
    <svg aria-hidden="true" width="100%" height="100%">
      @if (ctx.selected()) {
        <path class="halo" [attr.d]="geometry().path" [attr.stroke-width]="geometry().strokeWidth + 5" />
      }
      <path
        [attr.d]="geometry().path"
        [attr.stroke-width]="geometry().strokeWidth"
        [attr.stroke-dasharray]="geometry().dashes.join(' ') || null"
      />
      @if (geometry().details; as details) {
        <path class="details" [attr.d]="details" [attr.stroke-width]="geometry().strokeWidth" />
      }
    </svg>
    <div
      class="body"
      [class.body--out]="geometry().textSide"
      [class.body--above]="geometry().textSide === 'top'"
      [style.top.px]="geometry().textSide ? null : geometry().textY - size().height / 2"
    >
      @if (ctx.data().media; as media) {
        @if (media.src && !failed()) {
          <img
            [class.avatar]="media.kind === 'avatar'"
            [src]="media.src"
            [alt]="media.alt"
            (error)="failed.set(true)"
          />
        } @else {
          <span
            class="fallback"
            [class.avatar]="media.kind === 'avatar'"
            role="img"
            [attr.aria-label]="media.alt"
          >
            {{ media.fallback || (media.kind === 'avatar' ? '?' : 'DOC') }}
          </span>
        }
      }
      <strong>{{ ctx.data().title ?? ctx.id }}</strong>
      @if (ctx.data().badge; as badge) {
        <small>{{ badge }}</small>
      }
      <div data-nf-nodrag="true" (pointerdown)="$event.stopPropagation()">
        <ng-content />
      </div>
    </div>
    @for (port of geometry().anchors; track port.type + ':' + port.id) {
      <n-flow-handle
        [type]="port.type"
        [id]="port.id"
        [label]="port.label"
        [portType]="port.portType"
        [position]="port.position"
        [isConnectable]="ctx.node().connectable !== false"
        [anchor]="port"
      />
    }
    @if (store.interactive() && ctx.selected()) {
      <n-flow-node-toolbar [attr.aria-label]="t.nodeAppearance" [offset]="16">
        <button
          type="button"
          [attr.aria-label]="t.shape"
          [title]="t.shape"
          [attr.aria-expanded]="open() === 'shape'"
          (click)="toggle('shape', $event)"
        >
          <n-flow-icon [icon]="icon()" />
        </button>
        <button
          type="button"
          [attr.aria-label]="t.nodeColor"
          [title]="t.nodeColor"
          [attr.aria-expanded]="open() === 'color'"
          (click)="toggle('color', $event)"
        >
          <span class="sample"></span>
        </button>
        @if (open(); as part) {
          <div class="nf-node-toolbar__more" [class.nf-node-toolbar__more--below]="opensBelow()" (keydown.escape)="close($event)">
            @if (part === 'shape') {
              <n-flow-choice
                class="nf-choice--shapes"
                [label]="t.shape"
                [options]="shapes()"
                [value]="geometry().shape"
                (choose)="change({ shape: $event })"
              />
            } @else {
              <n-flow-color
                [label]="t.nodeColor"
                [value]="geometry().color"
                (pick)="change({ color: $event ?? undefined })"
              />
            }
          </div>
        }
      </n-flow-node-toolbar>
      @if (ctx.node().resizable !== false) {
        <n-flow-node-resizer
          [minWidth]="48"
          [minHeight]="40"
          [showEdges]="false"
        />
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      position: relative;
      color: var(--nf-text);
    }
    :host > svg {
      position: absolute;
      inset: 0;
      overflow: visible;
      pointer-events: none;
    }
    :host > svg path {
      stroke: var(--accent);
      stroke-linejoin: round;
      fill: var(
        --fill,
        color-mix(in srgb, var(--accent) 12%, var(--nf-surface))
      );
    }
    :host > svg .halo {
      fill: none;
      stroke: var(--nf-primary-bright);
      opacity: 0.45;
    }
    :host > svg .details {
      fill: none;
    }
    @media (forced-colors: active) {
      :host > svg path {
        fill: Canvas;
        stroke: CanvasText;
      }
      :host > svg .halo {
        fill: none;
        stroke: Highlight;
        opacity: 1;
      }
      :host > svg .details {
        fill: none;
      }
      .body {
        color: CanvasText;
      }
    }
    .body {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 5px;
      color: var(--text, inherit);
      text-align: center;
      width: 72%;
      font: 13px/1.15 system-ui;
    }
    .body--out {
      position: absolute;
      top: calc(100% + 4px);
      left: 50%;
      width: max-content;
      max-width: 130px;
      transform: translateX(-50%);
    }
    .body--above {
      top: auto;
      bottom: calc(100% + 4px);
    }
    .body--out strong {
      white-space: normal;
      font-weight: 500;
    }
    strong,
    small {
      max-width: 100%;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    small,
    .fallback {
      color: var(--nf-text);
      background: color-mix(in srgb, var(--accent) 22%, transparent);
      border-radius: 12px;
      padding: 3px 9px;
    }
    img,
    .fallback {
      display: grid;
      place-items: center;
      width: 54px;
      height: 36px;
      object-fit: cover;
      border-radius: 5px;
      padding: 0;
    }
    .avatar {
      width: 36px;
      border-radius: 50%;
    }
    button {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      padding: 2px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--nf-primary-bright);
      outline-offset: 1px;
    }
    button:hover,
    button[aria-expanded='true'] {
      background: color-mix(in srgb, var(--accent) 28%, transparent);
    }
    .sample {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--accent);
      forced-color-adjust: none;
    }
  `,
})
export class NFlowShapeNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowShapeNodeData>();
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly size = computed(() => getNodeDimensions(this.ctx.node()));
  protected readonly geometry = computed(() =>
    getShapeGeometry(this.ctx.node(), this.size(), this.store.shapes()),
  );
  protected readonly failed = linkedSignal({
    source: () => this.ctx.data().media?.src,
    computation: () => false,
  });
  /** Part of the toolbar that is open. It closes when the node is not selected. */
  protected readonly open = linkedSignal<boolean, 'shape' | 'color' | null>({
    source: () => this.ctx.selected(),
    computation: () => null,
  });
  protected readonly shapes = computed<readonly FlowChoice[]>(() =>
    getAllShapes(this.store.shapes()).map((shape) => ({
      value: shape.name,
      label: getShapeLabel(shape, this.t),
      icon: createShapeIcon(shape),
    })),
  );
  protected readonly icon = computed(() =>
    createShapeIcon(
      getShapeDefinition(this.geometry().shape, this.store.shapes()),
    ),
  );

  protected readonly opensBelow = signal(false);

  protected toggle(part: 'shape' | 'color', event: Event): void {
    const button = event.currentTarget as HTMLElement;
    const canvas = button.closest('.nf-flow');
    const room =
      button.getBoundingClientRect().top -
      (canvas?.getBoundingClientRect().top ?? 0);
    this.opensBelow.set(room < 150 * this.store.viewport().zoom);
    this.open.update((open) => (open === part ? null : part));
  }

  protected close(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const toolbar = (event.currentTarget as HTMLElement).parentElement;
    this.open.set(null);
    toolbar?.querySelector('button')?.focus();
  }

  protected change(patch: NFlowNodeAppearance): void {
    const current = this.geometry();
    if (
      (patch.shape ?? current.shape) === current.shape &&
      (patch.color ?? current.color) === current.color
    )
      return;
    this.store.updateNodes(
      [this.ctx.id],
      (node) => ({ appearance: { ...node.appearance, ...patch } }),
      Object.keys(patch).join(),
    );
  }
}
