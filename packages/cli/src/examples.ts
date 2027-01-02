import { styleText } from 'node:util';
import { PACKAGES, type PackageId } from '../../schematics/src/index.ts';

/** The first lines to write with each package. */
export const EXAMPLES: Record<PackageId, { symbols: string; code: string }> = {
  ui: {
    symbols: 'NButton',
    code: '<n-button variant="primary">Hello</n-button>',
  },
  charts: {
    symbols: 'NChart, NChartSeries',
    code: `<n-chart title="Sales" [categories]="['Mon', 'Tue']">
  <n-chart-series name="Sales" type="bar" [data]="[5, 9]" />
</n-chart>`,
  },
  flow: {
    symbols: 'NFlowComponent',
    code: '<n-flow [nodes]="nodes" [edges]="edges" />',
  },
  editor: {
    symbols: 'NEditor',
    code: '<n-editor [(markdown)]="text" />',
  },
  scheduler: {
    symbols: 'NScheduler',
    code: '<n-scheduler [events]="events" />',
  },
  mobile: {
    symbols: 'NeuralMobileService',
    code: `inject(NeuralMobileService).haptic('success');`,
  },
};

export function example(id: PackageId): string {
  const { symbols, code } = EXAMPLES[id];
  return [
    id === 'mobile' ? 'Try it:' : 'Try it in a component:',
    `import { ${symbols} } from '${PACKAGES[id].name}';`,
    ...code.split('\n'),
  ]
    .map((line, index) => (index === 0 ? line : styleText('cyan', line)))
    .join('\n');
}
