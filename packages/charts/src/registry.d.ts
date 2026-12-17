import type * as EChartsCore from 'echarts/core';
/**
 * Lazily loads `echarts/core` with tree-shakeable chart modules and both
 * SVG + Canvas renderers. Safe to import on the server; only executes in the browser.
 */
export declare function loadNeuralECharts(): Promise<typeof EChartsCore>;
//# sourceMappingURL=registry.d.ts.map