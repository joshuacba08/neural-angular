import {
  ChangeDetectionStrategy,
  Component,
  signal,
  viewChild,
} from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  NFlowHandleComponent,
  NFlowNodeTemplateDirective,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import {
  NFlowExportComponent,
  exportFlowImage,
  saveFlowFile,
} from '@neuralangular/angular-flow/export';
import { NButton } from '@neuralangular/angular-ui';

interface Stock {
  readonly name: string;
  readonly left: number;
  readonly total: number;
}

const SHELVES: Record<string, [x: number, y: number, Stock]> = {
  farm: [0, 90, { name: 'Farm', left: 84, total: 100 }],
  north: [290, 0, { name: 'North store', left: 31, total: 80 }],
  south: [290, 180, { name: 'South store', left: 9, total: 60 }],
  market: [580, 90, { name: 'Market', left: 22, total: 40 }],
};

@Component({
  selector: 'app-image-flow',
  imports: [
    NButton,
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowControlsComponent,
    NFlowExportComponent,
    NFlowHandleComponent,
    NFlowNodeTemplateDirective,
  ],
  template: `
    <div class="bar">
      <p>The image has the nodes as they are here, with their own HTML.</p>
      <n-button size="sm" [disabled]="busy()" (click)="save()">
        Save two nodes
      </n-button>
    </div>
    <n-flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <ng-template nFlowNodeTemplate="stock" let-data="data">
        <n-flow-handle type="target" position="left" />
        <article class="stock" [class.stock--low]="data.left / data.total < 0.2">
          <strong>{{ data.name }}</strong>
          <span>{{ data.left }} of {{ data.total }} boxes</span>
          <div class="stock__bar">
            <i [style.width.%]="(data.left / data.total) * 100"></i>
          </div>
        </article>
        <n-flow-handle type="source" position="right" />
      </ng-template>
      <n-flow-background />
      <n-flow-controls>
        <n-flow-export fileName="stock" />
      </n-flow-controls>
    </n-flow>
  `,
  styles: `
    .stock {
      display: grid;
      gap: 4px;
      inline-size: 180px;
      padding: 14px;
      border: 1px solid var(--n-border-2);
      border-radius: 14px;
      background: linear-gradient(160deg, var(--n-surface-3), var(--n-surface-1));
      color: var(--n-text-1);
      font-size: 13px;
    }
    .stock span { color: var(--n-text-2); font-size: 12px; }
    .stock__bar { block-size: 6px; border-radius: 3px; background: rgb(128 128 128 / 0.25); overflow: hidden; }
    .stock__bar i { display: block; block-size: 100%; background: #10b981; }
    .stock--low .stock__bar i { background: #ef4444; }
    .stock--low strong::after { content: ' · low'; color: #ef4444; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageFlow {
  private readonly flow = viewChild.required(NFlowComponent);
  protected readonly busy = signal(false);

  protected readonly nodes = signal<NFlowNode[]>(
    Object.entries(SHELVES).map(([id, [x, y, data]]) => ({
      id,
      type: 'stock',
      position: { x, y },
      data: { ...data },
    })),
  );
  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'a', source: 'farm', target: 'north', label: '2 trucks' },
    { id: 'b', source: 'farm', target: 'south', label: '1 truck' },
    { id: 'c', source: 'north', target: 'market' },
    { id: 'd', source: 'south', target: 'market', strokeDash: 'dashed' },
  ]);

  protected async save(): Promise<void> {
    this.busy.set(true);
    try {
      const { blob } = await exportFlowImage(this.flow(), {
        nodeIds: ['farm', 'north'],
        theme: 'light',
        scale: 3,
      });
      saveFlowFile(blob, 'farm-and-north.png');
    } finally {
      this.busy.set(false);
    }
  }
}
