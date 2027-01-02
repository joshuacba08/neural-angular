import {
  ChangeDetectionStrategy,
  Component,
  signal,
  viewChild,
} from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { mindMapLayout } from '@neuralangular/angular-flow/layouts';
import { NTextarea } from '@neuralangular/angular-ui';

const OUTLINE = `Trip to Lisbon
  Before
    Book the train
    Find a room
  Food
    Market
    Custard tarts
  Walks
    Alfama
    The river
  Budget`;

@Component({
  selector: 'app-mind-map-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent, NTextarea],
  template: `
    <div class="split">
      <n-textarea
        label="Outline, with two spaces for each level"
        [rows]="12"
        [value]="outline()"
        (valueChange)="draw($event)"
      />
      <n-flow
        [(nodes)]="nodes"
        [(edges)]="edges"
        [defaultEdgeOptions]="{ type: 'bezier' }"
        fitViewOnInit
      >
        <n-flow-background />
      </n-flow>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MindMapFlow {
  protected readonly outline = signal(OUTLINE);
  protected readonly nodes = signal<NFlowNode[]>([]);
  protected readonly edges = signal<NFlowEdge[]>([]);
  private readonly flow = viewChild.required(NFlowComponent);

  constructor() {
    this.draw(OUTLINE);
  }

  protected draw(outline: string): void {
    this.outline.set(outline);
    const { nodes, edges } = readOutline(outline);
    this.nodes.set(nodes);
    this.edges.set(edges);
    // The flow gets the new nodes first.
    setTimeout(() => this.flow().autoLayout({ layout: mindMapLayout }));
  }
}

function readOutline(text: string) {
  const nodes: NFlowNode[] = [];
  const edges: NFlowEdge[] = [];
  /** The last node of each level. */
  const path: { id: string; indent: number }[] = [];
  for (const [i, line] of text.split('\n').entries()) {
    const title = line.trim();
    if (!title) {
      continue;
    }
    const id = `line-${i}`;
    const indent = line.search(/\S/);
    while (path.length > 0 && path[path.length - 1].indent >= indent) {
      path.pop();
    }
    const parent = path[path.length - 1];
    if (parent) {
      edges.push({ id, source: parent.id, target: id });
    }
    path.push({ id, indent });
    nodes.push({
      id,
      type: 'shape',
      position: { x: 0, y: 0 },
      width: Math.max(90, title.length * 8 + 36),
      height: 44,
      data: { title },
      appearance: { shape: 'pill' },
    });
  }
  return { nodes, edges };
}
