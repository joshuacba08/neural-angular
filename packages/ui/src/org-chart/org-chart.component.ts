import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  forwardRef,
  Input,
  input,
  numberAttribute,
  OnInit,
  Output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

export interface NOrgChartNode {
  label: string;
  role?: string;
  styleClass?: string;
  inlineStyle?: string;
  labelStyle?: string;
  children?: NOrgChartNode[];
  layout?: 'horizontal' | 'vertical';
  expanded?: boolean;
}

/**
 * One node of an `n-org-chart`, which renders it.
 *
 * @docsPrivate
 */
@Component({
  selector: 'n-org-chart-node',
  standalone: true,
  imports: [CommonModule, forwardRef(() => NOrgChartNodeComponent)],
  template: `
    <div class="n-org-node">
      <div
        class="nn-org-box"
        [class.nn-org-box--selectable]="selectable"
        [class.nn-org-box--selected]="selectedNode === node"
        [ngClass]="node.styleClass || ''"
        [attr.style]="node.inlineStyle || null"
        (click)="onSelect()"
      >
        <div class="nn-org-name" [attr.style]="node.labelStyle || null">
          @if (selectable) {
            <!-- The click reaches the box, which selects the node. -->
            <button
              type="button"
              class="nn-org-select"
              [attr.aria-pressed]="selectedNode === node"
            >
              {{ node.label }}
            </button>
          } @else {
            {{ node.label }}
          }
        </div>
        @if (node.role) {
          <div class="nn-org-role">{{ node.role }}</div>
        }
        @if (collapsible && node.children?.length) {
          <button
            type="button"
            class="nn-org-toggle"
            [attr.aria-expanded]="isExpanded()"
            [attr.aria-label]="isExpanded() ? t.collapseItem(node.label) : t.expandItem(node.label)"
            (click)="toggleCollapse($event)"
          >
            <bdi dir="ltr">{{ isExpanded() ? '−' : '+' + node.children!.length }}</bdi>
          </button>
        }
      </div>

      @if (node.children?.length && isExpanded()) {
        @if (effectiveLayout === 'horizontal') {
          <ul class="n-org-node__children n-org-node__children--horizontal">
            @for (child of node.children; track child) {
              <li class="n-org-node__branch">
                <n-org-chart-node
                  [node]="child"
                  [collapsible]="collapsible"
                  [selectable]="selectable"
                  [selectedNode]="selectedNode"
                  (nodeSelected)="nodeSelected.emit($event)"
                />
              </li>
            }
          </ul>
        } @else {
          <div class="n-org-node__children n-org-node__children--vertical">
            @for (child of node.children; track child) {
              <div class="n-org-node__vertical-link" aria-hidden="true"></div>
              <n-org-chart-node
                [node]="child"
                [collapsible]="collapsible"
                [selectable]="selectable"
                [selectedNode]="selectedNode"
                (nodeSelected)="nodeSelected.emit($event)"
              />
            }
          </div>
        }
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NOrgChartNodeComponent implements OnInit {
  protected readonly t = injectNeuralMessages();
  /** Node to render. */
  @Input() node!: NOrgChartNode;
  /** Shows the button that collapses the children. */
  @Input() collapsible = false;
  /** Lets the user select the node. */
  @Input() selectable = false;
  /** Node that is currently selected. */
  @Input() selectedNode: NOrgChartNode | null = null;
  /** Emitted with the node that the user selects. */
  @Output() nodeSelected = new EventEmitter<NOrgChartNode>();

  protected readonly collapsed = signal(false);

  ngOnInit(): void {
    if (this.node?.expanded === false) {
      this.collapsed.set(true);
    }
  }

  protected isExpanded(): boolean {
    return !this.collapsed();
  }

  protected toggleCollapse(event: MouseEvent): void {
    event.stopPropagation();
    this.collapsed.set(!this.collapsed());
  }

  protected onSelect(): void {
    if (this.selectable) {
      this.nodeSelected.emit(this.node);
    }
  }

  get effectiveLayout(): 'horizontal' | 'vertical' {
    return this.node.layout || 'horizontal';
  }
}

/** Tree diagram of an organization or another hierarchy. */
@Component({
  selector: 'n-org-chart',
  standalone: true,
  imports: [CommonModule, NOrgChartNodeComponent],
  template: `
    <div class="n-org-shell">
      @if (zoomable()) {
        <div class="n-org-zoom-bar">
          <button type="button" class="n-org-zoom-btn" (click)="adjustZoom(-0.1)" [attr.aria-label]="t.zoomOut">−</button>
          <button type="button" class="n-org-zoom-btn" (click)="zoom.set(1)">{{ Math.round(zoom() * 100) }}%</button>
          <button type="button" class="n-org-zoom-btn" (click)="adjustZoom(0.1)" [attr.aria-label]="t.zoomIn">+</button>
        </div>
      }
      <div class="n-org-viewport">
      <div
        class="n-org-chart"
        [style.zoom]="zoom() !== 1 ? zoom() : null"
        [style.--n-org-box-spacing.px]="boxSpacing()"
        [style.--n-org-level-gap.px]="levelGap()"
        [style.--n-org-child-gap.px]="childGap()"
      >
        @for (node of data; track node) {
          <n-org-chart-node
            [node]="node"
            [collapsible]="collapsible()"
            [selectable]="selectionMode() !== 'none'"
            [selectedNode]="selectedNode()"
            (nodeSelected)="handleSelect($event)"
          />
        }
      </div>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .n-org-chart {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: max-content;
        min-width: 100%;
      }

      /* A wide chart scrolls. The space is for the buttons at its edge. */
      .n-org-viewport {
        box-sizing: border-box;
        width: 100%;
        padding: 6px 6px 14px;
        overflow-x: auto;
      }

      .n-org-node {
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .nn-org-box {
        box-sizing: content-box;
        position: relative;
        z-index: 1;
        padding: 10px 14px;
        border-radius: var(--n-radius-md, 12px);
        border: 1px solid transparent;
        background:
          linear-gradient(var(--n-surface-2, #141426), var(--n-surface-2, #141426)) padding-box,
          var(--n-gradient-border-primary) border-box;
        text-align: center;
        min-width: 116px;
      }

      .nn-org-name {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
      }

      .nn-org-role {
        font-size: 9.5px;
        color: var(--n-text-3);
        margin-top: 2px;
        font-family: var(--n-font-mono, 'JetBrains Mono', monospace);
      }

      /* Horizontal sibling groups */
      .n-org-node__children--horizontal {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        justify-content: center;
        list-style: none;
        margin: 0;
        padding: var(--n-org-level-gap, 20px) 0 0;
        position: relative;
      }

      .n-org-node__children--horizontal::before {
        content: '';
        position: absolute;
        top: 0;
        left: 50%;
        width: 1.5px;
        height: var(--n-org-level-gap, 20px);
        background: var(--n-border-2, rgba(255, 255, 255, 0.12));
        transform: translateX(-50%);
      }

      .n-org-node__branch {
        display: flex;
        flex-direction: column;
        align-items: center;
        position: relative;
        padding: var(--n-org-level-gap, 20px) 0 0;
        padding-inline: var(--n-org-box-spacing, 22px);
      }

      .n-org-node__branch::before {
        content: '';
        position: absolute;
        top: 0;
        left: 50%;
        width: 1.5px;
        height: calc(var(--n-org-level-gap, 20px) + 1px);
        background: var(--n-border-2, rgba(255, 255, 255, 0.12));
        transform: translateX(-50%);
        z-index: 1;
      }

      .n-org-node__branch::after {
        content: '';
        position: absolute;
        top: 0;
        inset-inline: 0;
        height: 1.5px;
        background: var(--n-border-1, rgba(255, 255, 255, 0.07));
        z-index: 0;
      }

      .n-org-node__branch:first-child::after {
        inset-inline-start: 50%;
        inset-inline-end: 0;
      }

      .n-org-node__branch:last-child::after {
        inset-inline-start: 0;
        inset-inline-end: 50%;
      }

      .n-org-node__branch:only-child::after {
        display: none;
      }

      /* Vertical child chains */
      .n-org-node__children--vertical {
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .n-org-node__vertical-link {
        width: 1.5px;
        height: var(--n-org-child-gap, 18px);
        background: var(--n-border-1, rgba(255, 255, 255, 0.07));
        flex-shrink: 0;
      }

      .n-org-shell {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }

      .n-org-zoom-bar {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px;
        border-radius: var(--n-radius-sm, 8px);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
      }

      .n-org-zoom-btn {
        min-width: 28px;
        height: 26px;
        padding: 0 8px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--n-text-2);
        font-family: var(--n-font-mono);
        font-size: 11px;
        cursor: pointer;
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-org-zoom-btn:hover {
          background: rgb(var(--n-ink) / 0.07);
          color: var(--n-text-1);
        }
      }

      .n-org-zoom-btn:focus-visible,
      .nn-org-toggle:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        .nn-org-box--selectable {
          transition: none !important;
        }
      }

      .nn-org-box--selectable {
        cursor: pointer;
        transition: transform 140ms ease, box-shadow 140ms ease;
      }

      @media (hover: hover) {
        .nn-org-box--selectable:hover {
          transform: translateY(-2px);
        }
      }

      .nn-org-select {
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        cursor: inherit;
        outline: none;
      }

      .nn-org-box:has(.nn-org-select:focus-visible) {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 3px;
      }

      .nn-org-box--selected {
        box-shadow: 0 0 0 2px var(--n-color-primary), 0 8px 24px color-mix(in srgb, var(--n-color-secondary) 28%, transparent);
      }

      .nn-org-toggle {
        position: absolute;
        bottom: -11px;
        left: 50%;
        transform: translateX(-50%);
        height: 20px;
        min-width: 20px;
        padding: 0 6px;
        border-radius: 999px;
        border: 1px solid var(--n-border-2);
        background: var(--n-surface-3, #1c1c36);
        color: var(--n-color-primary-bright);
        font-family: var(--n-font-mono);
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
        z-index: 2;
      }

      @media (forced-colors: active) {
        .n-org-node__children::before,
        .n-org-node__branch::before,
        .n-org-node__branch::after {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NOrgChart {
  protected readonly t = injectNeuralMessages();
  protected readonly Math = Math;
  /** Array of NOrgChartNode objects representing the hierarchical structure. */
  @Input() data: NOrgChartNode[] = [];
  /** Emitted with the node that the user selects. */
  @Output() nodeSelect = new EventEmitter<NOrgChartNode>();

  /**
   * Horizontal padding per branch column (px); gap between siblings is 2× this
   * value.
   */
  readonly boxSpacing = input(22, { transform: numberAttribute });
  /** Vertical connector length between hierarchy levels (px). */
  readonly levelGap = input(20, { transform: numberAttribute });
  /** Vertical gap in single-child chains (px). */
  readonly childGap = input(18, { transform: numberAttribute });
  /** Adds per-node collapse/expand pill displaying child count. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Enables interactive node selection. */
  readonly selectionMode = input<'none' | 'single'>('none');
  /** Displays − / 100% / + zoom toolbar. */
  readonly zoomable = input(false, { transform: booleanAttribute });

  protected readonly zoom = signal(1);
  protected readonly selectedNode = signal<NOrgChartNode | null>(null);

  protected adjustZoom(delta: number): void {
    const next = Math.max(0.6, Math.min(1.4, Number((this.zoom() + delta).toFixed(2))));
    this.zoom.set(next);
  }

  protected handleSelect(node: NOrgChartNode): void {
    this.selectedNode.set(node);
    this.nodeSelect.emit(node);
  }
}
