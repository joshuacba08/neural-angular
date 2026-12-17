import '@angular/compiler';
import assert from 'node:assert/strict';

import {
  NActivityMatrixCard,
  NCapsuleBarCard,
  NChart,
  NChartCard,
  NKpiChartCard,
  NRankedBarCard,
  NRingQuotaCard,
  NSyncedCharts,
  NEURAL_CHART_DARK_PALETTE,
  NEURAL_CHART_LIGHT_PALETTE,
  buildCompoundChartOption,
  mergeChartOptions,
  resolveNeuralChartPalette,
} from '../../packages/charts/dist/fesm2022/neuralangular-angular-charts.mjs';

// 0. Public widget organism exports exist cleanly under Node SSR
for (const sym of [
  NChart,
  NSyncedCharts,
  NChartCard,
  NKpiChartCard,
  NCapsuleBarCard,
  NRingQuotaCard,
  NRankedBarCard,
  NActivityMatrixCard,
]) {
  assert.equal(typeof sym, 'function');
}

// 1. SSR-safe palette resolution (no DOM) + preset palettes
const dark = resolveNeuralChartPalette('dark', null);
const light = resolveNeuralChartPalette('light', null);
const oceanLight = resolveNeuralChartPalette('light', null, 'ocean');
const emeraldDark = resolveNeuralChartPalette('dark', null, 'emerald');
assert.equal(dark.canvas, NEURAL_CHART_DARK_PALETTE.canvas);
assert.equal(light.canvas, NEURAL_CHART_LIGHT_PALETTE.canvas);
assert.notEqual(dark.surface, light.surface);
assert.equal(oceanLight.series[0], '#0b3b8c');
assert.equal(emeraldDark.series[0], '#34d399');
assert.notEqual(oceanLight.series[0], light.series[0]);

// 2. Compound option compilation with bands, annotations, and reference lines
const compiled = buildCompoundChartOption(
  {
    title: 'Release-room health index',
    subtitle: 'Four launch metrics indexed to 100',
    categories: ['Jan', 'Feb', 'Mar', 'Apr'],
    series: [
      { name: 'Expansion ARR', type: 'line', data: [100, 128, 165, 224], area: true },
      { name: 'Retention', type: 'line', data: [100, 102, 103, 112], lineStyle: 'dashed' },
    ],
    bands: [{ label: 'Public beta', from: 'Feb', to: 'Mar', color: '#06b6d4' }],
    annotations: [{ label: 'Pricing lift', sublabel: '+105 pts', coord: ['Mar', 165] }],
    referenceLines: [{ label: 'Indexed baseline', value: 100 }],
  },
  dark,
);

assert.equal(Array.isArray(compiled.series), true);
assert.equal(compiled.series.length, 2);
assert.ok(compiled.series[0].markArea);
assert.ok(compiled.series[0].markLine);
assert.ok(compiled.series[0].markPoint);

// 3. Deep option override merge
const merged = mergeChartOptions(compiled, {
  grid: { right: 48 },
});
assert.equal(merged.grid.right, 48);
assert.equal(merged.grid.containLabel, true);

console.log('Neural Charts package tests passed (SSR-safe palettes, compound builder, merge).');
