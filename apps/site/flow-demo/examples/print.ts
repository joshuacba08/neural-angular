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
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { NFlowExportComponent } from '@neuralangular/angular-flow/export';
import { NButton } from '@neuralangular/angular-ui';

const LANES = ['Customer', 'Sales', 'Workshop', 'Quality', 'Delivery'];

/** Lane of each step, in order. */
const STEPS: [lane: number, step: string][] = [
  [0, 'Asks for a bicycle'], [1, 'Takes the measures'], [1, 'Writes the offer'], [0, 'Accepts it'],
  [1, 'Orders the parts'], [2, 'Receives the parts'], [3, 'Checks the parts'], [2, 'Builds the frame'],
  [2, 'Paints it'], [3, 'Checks the paint'], [2, 'Puts the wheels'], [2, 'Adjusts the brakes'],
  [3, 'Tests it on the road'], [1, 'Sends the invoice'], [0, 'Pays'], [4, 'Packs it'],
  [4, 'Takes it home'], [0, 'Tries it'], [1, 'Calls a month later'], [2, 'Makes the first repair'],
];

const STEP_WIDTH = 190;
const LANE_HEIGHT = 190;

@Component({
  selector: 'app-print-flow',
  imports: [
    NButton,
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowControlsComponent,
    NFlowExportComponent,
  ],
  template: `
    <div class="bar">
      <p>The process is too large for a sheet. Here it goes on four.</p>
      <n-button size="sm" (click)="exporter().openPrint()">Print</n-button>
    </div>
    <n-flow
      [(nodes)]="nodes"
      [(edges)]="edges"
      [defaultEdgeOptions]="{ type: 'smoothstep' }"
      fitViewOnInit
    >
      <n-flow-background />
      <n-flow-controls>
        <n-flow-export
          fileName="Bicycle workshop"
          [actions]="['print', 'png']"
          [printOptions]="{ paper: 'a4', sheets: 4 }"
        />
      </n-flow-controls>
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintFlow {
  protected readonly exporter = viewChild.required(NFlowExportComponent);

  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'process',
      type: 'lanes',
      position: { x: 0, y: 0 },
      width: STEPS.length * STEP_WIDTH * 0.5 + 260,
      data: { title: 'A bicycle made to measure' },
      lanes: {
        lanes: LANES.map((label) => ({ id: label, label, size: LANE_HEIGHT })),
      },
    },
    ...STEPS.map(([lane, label], i) => ({
      id: `${i}`,
      type: 'shape',
      parentId: 'process',
      position: {
        x: 60 + i * STEP_WIDTH * 0.5,
        y: 62 + lane * LANE_HEIGHT + (i % 2) * 74,
      },
      width: 150,
      height: 56,
      appearance: { shape: 'rounded' },
      data: { title: `${i + 1}. ${label}` },
    })),
  ]);

  protected readonly edges = signal<NFlowEdge[]>(
    STEPS.slice(1).map((_, i) => ({
      id: `e${i}`,
      source: `${i}`,
      target: `${i + 1}`,
      floating: true,
    })),
  );
}
