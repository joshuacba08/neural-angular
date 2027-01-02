import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  type NFlowLayoutChoice,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { timelineLayout } from '@neuralangular/angular-flow/layouts';

@Component({
  selector: 'app-timeline-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent, NFlowControlsComponent],
  template: `
    <n-flow [(nodes)]="nodes" [layouts]="layouts" fitViewOnInit>
      <n-flow-background />
      <n-flow-controls />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineFlow {
  protected readonly layouts: NFlowLayoutChoice[] = [
    {
      id: 'timeline',
      layout: timelineLayout,
      options: { timeKey: 'date', nodeSep: 20 },
    },
    {
      id: 'vertical',
      label: 'Timeline, going down',
      layout: timelineLayout,
      options: { timeKey: 'date', nodeSep: 20, direction: 'TB' },
    },
  ];

  protected readonly nodes = signal<NFlowNode[]>([
    at('Opening', '2027-06-04', 0, 120),
    at('First sketch', '2027-01-11', 200, 0),
    at('Tests', '2027-04-20', 30, 240),
    at('Permits', '2027-02-08', 420, 180),
    at('Building work', '2027-03-01', 250, 110),
    at('Furniture', '2027-05-10', 460, 50),
  ]);
}

function at(label: string, date: string, x: number, y: number): NFlowNode {
  return { id: label, position: { x, y }, data: { label, subtitle: date, date } };
}
