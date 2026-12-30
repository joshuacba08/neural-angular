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
  N_CHARTS_MESSAGES_EN,
  N_CHARTS_MESSAGES_ES,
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
// The bands and the lines have their own series, so they stay when the legend hides another one.
assert.equal(compiled.series.length, 3);
const marks = compiled.series[2];
assert.ok(marks.markArea);
assert.ok(marks.markLine);
assert.deepEqual(marks.data, [['Jan', 100]]);
assert.ok(compiled.series[0].markPoint);
assert.deepEqual(compiled.legend.data, ['Expansion ARR', 'Retention']);

// 3. Deep option override merge
const merged = mergeChartOptions(compiled, {
  grid: { right: 48 },
  series: [{ step: 'end' }],
  yAxis: [{ min: 50 }],
});
assert.equal(merged.grid.right, 48);
assert.equal(merged.grid.left, compiled.grid.left);
assert.equal(merged.series.length, 3);
assert.equal(merged.series[0].step, 'end');
assert.equal(merged.series[0].name, 'Expansion ARR');
assert.equal(merged.yAxis[0].min, 50);
assert.equal(merged.yAxis[0].type, 'value');
assert.equal(compiled.series[0].step, undefined);

// 4. The x axis depends on the data
const xAxis = (data, input = {}) =>
  buildCompoundChartOption({ ...input, series: [{ name: 'A', data }] }, dark).xAxis;
assert.equal(xAxis([5, 9]).type, 'category');
assert.deepEqual(xAxis([5, 9]).data, ['1', '2']);
assert.equal(xAxis([['2026-05-01', 5]]).type, 'time');
assert.equal(xAxis([[3, 5]]).type, 'value');
assert.equal(xAxis([['North', 5]]).type, 'category');
assert.equal(xAxis([[10, 5]], { xAxisType: 'log' }).type, 'log');

// 5. Horizontal bars, stacks and a second axis
const bars = buildCompoundChartOption(
  {
    categories: ['North', 'South'],
    horizontal: true,
    referenceLines: [{ label: 'Goal', value: 9 }],
    series: [
      { name: 'A', type: 'bar', stack: 'all', data: [1, 2] },
      { name: 'B', type: 'bar', stack: 'all', data: [3, 4] },
    ],
  },
  dark,
);
assert.equal(bars.yAxis.type, 'category');
assert.equal(bars.xAxis.type, 'value');
assert.equal(bars.series[0].itemStyle.borderRadius, undefined);
assert.deepEqual(bars.series[1].itemStyle.borderRadius, [0, 6, 6, 0]);
assert.deepEqual(bars.series[2].data, [[9, 'North']]);
const twoAxes = buildCompoundChartOption(
  { series: [{ name: 'A', data: [1] }, { name: 'B', data: [2], yAxisIndex: 1 }] },
  dark,
);
assert.equal(twoAxes.yAxis.length, 2);
assert.equal(twoAxes.series[1].yAxisIndex, 1);

// 6. All the texts are translated
assert.deepEqual(Object.keys(N_CHARTS_MESSAGES_ES), Object.keys(N_CHARTS_MESSAGES_EN));

// 7. The zoom slider has the first color of the palette, in any format
const zoomColor = (color) =>
  buildCompoundChartOption(
    { showDataZoom: true, series: [{ name: 'A', data: [1, 2] }] },
    { ...dark, series: [color] },
  ).dataZoom[1].fillerColor;
assert.equal(zoomColor('#0f766e'), 'rgba(15, 118, 110, 0.16)');
assert.equal(
  zoomColor('oklch(0.6 0.1 180)'),
  'color-mix(in srgb, oklch(0.6 0.1 180) 16%, transparent)',
);

console.log('Neural Charts package tests passed (SSR-safe palettes, compound builder, merge).');
