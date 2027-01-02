import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowPaletteComponent,
  NFlowPropertiesComponent,
  type NFlowNode,
  type NFlowPropertyField,
  type NFlowQuickAddItem,
} from '@neuralangular/angular-flow';

const ITEMS: readonly NFlowQuickAddItem[] = [
  {
    id: 'task',
    type: 'shape',
    label: 'Task',
    keywords: ['step', 'work'],
    appearance: { shape: 'rounded', color: '#14b8a6' },
    defaultData: { title: 'Task', owner: 'sales', days: 2 },
  },
  {
    id: 'review',
    type: 'shape',
    label: 'Review',
    appearance: { shape: 'document', color: '#a855f7' },
    defaultData: { title: 'Review', owner: 'legal', days: 1, blocking: true },
  },
];

@Component({
  selector: 'app-properties-flow',
  imports: [
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowPaletteComponent,
    NFlowPropertiesComponent,
  ],
  template: `
    <n-flow-palette [flow]="flow" [items]="items" [shapes]="false" [searchable]="false" />
    <n-flow #flow [(nodes)]="nodes" fitViewOnInit>
      <n-flow-background />
    </n-flow>
    <n-flow-properties [flow]="flow" [fields]="fields" />
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 130px minmax(0, 1fr) 230px;
      height: 100%;
    }
    n-flow-properties {
      overflow-y: auto;
    }
    @media (max-width: 640px) {
      :host {
        grid-template: auto minmax(0, 1fr) 45% / 1fr;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PropertiesFlow {
  protected readonly items = ITEMS;
  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'offer',
      type: 'shape',
      position: { x: 0, y: 0 },
      width: 160,
      height: 80,
      data: { title: 'Send the offer', owner: 'sales', days: 2 },
      appearance: { shape: 'rounded', color: '#14b8a6' },
      selected: true,
    },
  ]);

  /** Fields of `node.data` that people can change. */
  protected readonly fields = (): readonly NFlowPropertyField[] => [
    { key: 'title', label: 'Title' },
    {
      key: 'owner',
      label: 'Owner',
      type: 'choice',
      options: [
        { value: 'sales', label: 'Sales' },
        { value: 'legal', label: 'Legal' },
      ],
    },
    { key: 'days', label: 'Days', type: 'number' },
    { key: 'blocking', label: 'Stops the process', type: 'switch' },
  ];
}
