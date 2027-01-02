import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowControlsComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import {
  N_FLOW_RECORD_TYPES,
  N_FLOW_RELATIONS,
} from '@neuralangular/angular-flow/notations';

@Component({
  selector: 'app-classes-flow',
  imports: [NFlowBackgroundComponent, NFlowComponent, NFlowControlsComponent],
  template: `
    <n-flow [(nodes)]="nodes" [(edges)]="edges" [nodeTypes]="types" fitViewOnInit>
      <n-flow-background />
      <n-flow-controls />
    </n-flow>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassesFlow {
  protected readonly types = N_FLOW_RECORD_TYPES;

  protected readonly nodes = signal<NFlowNode[]>([
    {
      id: 'printable',
      type: 'class',
      position: { x: 0, y: 0 },
      data: { title: 'Printable' },
      record: {
        stereotype: 'interface',
        fields: [],
        methods: [
          { id: 'print', name: 'print', parameters: '', type: 'void', visibility: 'public', abstract: true },
        ],
      },
    },
    {
      id: 'document',
      type: 'class',
      position: { x: 290, y: 0 },
      data: { title: 'Document' },
      record: {
        abstract: true,
        fields: [
          { id: 'title', name: 'title', type: 'string', visibility: 'protected' },
          { id: 'count', name: 'count', type: 'number', visibility: 'private', static: true },
        ],
        methods: [
          { id: 'save', name: 'save', parameters: 'path: string', type: 'boolean', visibility: 'public' },
        ],
      },
    },
    {
      id: 'page',
      type: 'class',
      position: { x: 660, y: 26 },
      data: { title: 'Page' },
      record: {
        fields: [{ id: 'number', name: 'number', type: 'number', visibility: 'public' }],
        methods: [],
      },
    },
    {
      id: 'invoice',
      type: 'class',
      position: { x: 130, y: 250 },
      data: { title: 'Invoice' },
      record: {
        fields: [{ id: 'total', name: 'total', type: 'Money', visibility: 'private' }],
        methods: [
          { id: 'pay', name: 'pay', parameters: 'by: Card', type: 'void', visibility: 'public' },
        ],
      },
    },
    {
      id: 'letter',
      type: 'class',
      position: { x: 480, y: 250 },
      data: { title: 'Letter' },
      record: {
        fields: [{ id: 'to', name: 'to', type: 'Address', visibility: 'private' }],
        methods: [
          { id: 'send', name: 'send', parameters: '', type: 'void', visibility: 'public' },
        ],
      },
    },
  ]);

  protected readonly edges = signal<NFlowEdge[]>([
    { id: 'e1', source: 'document', target: 'printable', ...N_FLOW_RELATIONS.realization },
    { id: 'e2', source: 'document', target: 'page', startLabel: '1', endLabel: '1..*', ...N_FLOW_RELATIONS.composition },
    { id: 'e3', source: 'invoice', target: 'document', floating: 'vertical', ...N_FLOW_RELATIONS.inheritance },
    { id: 'e4', source: 'letter', target: 'document', floating: 'vertical', ...N_FLOW_RELATIONS.inheritance },
  ]);
}
