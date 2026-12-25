import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import {
  getNodeDimensions,
  getShapeGeometry,
  type NFlowNodeAppearance,
} from '@neuralangular/angular-flow/core';
import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { injectNFlowNode } from '../../tokens.js';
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

const palette = ['rectangle', 'circle', 'diamond', 'hexagon'] as const;
const shapeIcons = Object.fromEntries(
  palette.map((shape) => [
    shape,
    getShapeGeometry(
      { id: 'icon', position: { x: 0, y: 0 }, data: {}, appearance: { shape } },
      { width: 20, height: 20 },
    ).path,
  ]),
);

/** Editable shape with named ports, optional media and projected Angular actions. */
@Component({
  selector: 'n-flow-shape-node',
  standalone: true,
  imports: [
    NFlowHandleComponent,
    NFlowNodeToolbarComponent,
    NFlowNodeResizerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width.px]': 'size().width',
    '[style.height.px]': 'size().height',
    '[style.--accent]': 'geometry().color',
    '[attr.data-shape]': 'geometry().shape',
  },
  template: `
    <svg aria-hidden="true" width="100%" height="100%">
      <path
        [attr.d]="geometry().path"
        [attr.stroke-width]="ctx.selected() ? 3 : 1.5"
      />
    </svg>
    <div class="body">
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
        [position]="port.type === 'source' ? 'right' : 'left'"
        [isConnectable]="ctx.node().connectable !== false"
        [anchor]="port"
      />
    }
    @if (store.interactive() && ctx.selected()) {
      <n-flow-node-toolbar [attr.aria-label]="t.nodeAppearance" [offset]="16">
        @for (shape of shapes; track shape) {
          <button
            type="button"
            [attr.aria-label]="t.shapes[shape]"
            [title]="t.shapes[shape]"
            [attr.aria-pressed]="geometry().shape === shape"
            (click)="change({ shape })"
          >
            <svg
              width="20"
              height="20"
              viewBox="-2 -2 24 24"
              aria-hidden="true"
            >
              <path [attr.d]="icons[shape]" />
            </svg>
          </button>
        }
        <input
          type="color"
          [attr.aria-label]="t.nodeColor"
          [title]="t.nodeColor"
          [value]="geometry().color"
          (change)="change({ color: picker.value })"
          #picker
        />
      </n-flow-node-toolbar>
      @if (ctx.node().resizable !== false) {
        <n-flow-node-resizer
          [minWidth]="140"
          [minHeight]="120"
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
    path {
      stroke: var(--accent);
      fill: color-mix(in srgb, var(--accent) 12%, var(--nf-surface));
    }
    .body {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 5px;
      text-align: center;
      width: 72%;
      font: 13px/1.15 system-ui;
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
    button,
    input {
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
    button:focus-visible,
    input:focus-visible {
      outline: 2px solid var(--nf-primary-bright);
      outline-offset: 1px;
    }
    button:hover,
    button[aria-pressed='true'] {
      background: color-mix(in srgb, var(--accent) 28%, transparent);
    }
    button path {
      stroke: var(--nf-text);
      stroke-width: 1.6;
    }
  `,
})
export class NFlowShapeNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowShapeNodeData>();
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly size = computed(() => getNodeDimensions(this.ctx.node()));
  protected readonly geometry = computed(() =>
    getShapeGeometry(this.ctx.node(), this.size()),
  );
  protected readonly failed = linkedSignal({
    source: () => this.ctx.data().media?.src,
    computation: () => false,
  });
  protected readonly shapes = palette;
  protected readonly icons = shapeIcons;
  protected change(patch: NFlowNodeAppearance): void {
    const current = this.geometry();
    if (
      (patch.shape ?? current.shape) === current.shape &&
      (patch.color ?? current.color) === current.color
    )
      return;
    this.store.recordHistorySnapshot();
    this.store.setNodes(
      this.store
        .nodes()
        .map((node) =>
          node.id === this.ctx.id
            ? { ...node, appearance: { ...node.appearance, ...patch } }
            : node,
        ),
    );
  }
}
