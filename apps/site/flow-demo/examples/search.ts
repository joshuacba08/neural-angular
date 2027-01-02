import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NFlowBackgroundComponent,
  NFlowComponent,
  NFlowOutlineComponent,
  NFlowSearchComponent,
  type NFlowEdge,
  type NFlowNode,
} from '@neuralangular/angular-flow';
import { NButton } from '@neuralangular/angular-ui';

const CITIES = [
  'Málaga',
  'Lima',
  'Nairobi',
  'Oslo',
  'Quito',
  'Kyoto',
  'Montréal',
  'Porto',
  'Hanoi',
  'Mérida',
  'Turin',
  'Accra',
];

@Component({
  selector: 'app-search-flow',
  imports: [
    NButton,
    NFlowBackgroundComponent,
    NFlowComponent,
    NFlowOutlineComponent,
    NFlowSearchComponent,
  ],
  template: `
    <div class="bar">
      <n-button size="sm" variant="outline" (click)="flow.openSearch()">
        Find a city
      </n-button>
    </div>
    <n-flow #flow [(nodes)]="nodes" [(edges)]="edges" fitViewOnInit>
      <n-flow-background />
      <n-flow-search position="top-right" />
      <n-flow-outline />
    </n-flow>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    n-flow {
      flex: 1;
      min-height: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchFlow {
  protected readonly nodes = signal<NFlowNode[]>(
    CITIES.map((title, i) => ({
      id: `city-${i}`,
      position: { x: (i % 4) * 280, y: Math.floor(i / 4) * 160 },
      data: { label: title, subtitle: i % 2 ? 'Arrivals' : 'Departures' },
    })),
  );

  protected readonly edges = signal<NFlowEdge[]>(
    CITIES.slice(1).map((_, i) => ({
      id: `route-${i}`,
      source: `city-${i}`,
      target: `city-${i + 1}`,
      label: i % 3 === 0 ? 'Night flight' : undefined,
    })),
  );
}
