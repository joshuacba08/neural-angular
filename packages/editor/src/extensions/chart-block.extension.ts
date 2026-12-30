import { Node, mergeAttributes } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import type { NEditorChartBlockSpec } from '../types.js';
import { createRichBlock, observeTheme, type RichBlock, usesLightTheme } from './rich-block.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nChartBlock: {
      /** Inserts a live interactive embedded Chart block (`:::chart ... :::`). */
      insertChartBlock: (spec?: Partial<NEditorChartBlockSpec>) => ReturnType;
    };
  }
}

export const DEFAULT_EMBEDDED_CHART_SPEC: NEditorChartBlockSpec = {
  title: 'Inference Latency vs. Throughput',
  chartType: 'area',
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  values: [64, 78, 72, 91, 86, 108, 124],
  unit: 'req/s',
};

const CHART_TYPES: readonly NEditorChartBlockSpec['chartType'][] = ['area', 'bar', 'line', 'donut'];

/** Reads the data of a chart. Returns null if it is not valid. */
function parseChartSpec(raw: string | null | undefined): NEditorChartBlockSpec | null {
  try {
    const parsed = JSON.parse(raw ?? '') as Partial<NEditorChartBlockSpec> | null;
    if (!Array.isArray(parsed?.labels) || !Array.isArray(parsed.values)) return null;
    const values = parsed.values.map(Number);
    if (values.length === 0 || values.some((value) => !Number.isFinite(value))) return null;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      chartType: CHART_TYPES.find((type) => type === parsed.chartType) ?? 'area',
      labels: parsed.labels.map(String),
      values,
      ...(typeof parsed.unit === 'string' ? { unit: parsed.unit } : {}),
    };
  } catch {
    return null;
  }
}

/** Puts JSON in several lines, or leaves it as it is if it has an error. */
function formatJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

interface EChartsMod {
  init: (el: HTMLElement, theme?: unknown, opts?: { renderer?: 'svg' | 'canvas' }) => {
    setOption: (opt: Record<string, unknown>, notMerge?: boolean) => void;
    resize: () => void;
    dispose: () => void;
  };
  use: (comps: unknown[]) => void;
}

let echartsReadyPromise: Promise<EChartsMod> | null = null;

function loadEmbeddedECharts(): Promise<EChartsMod> {
  if (!echartsReadyPromise) {
    echartsReadyPromise = Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers'),
    ]).then(([core, charts, components, renderers]) => {
      core.use([
        charts.LineChart,
        charts.BarChart,
        charts.PieChart,
        components.GridComponent,
        components.TooltipComponent,
        renderers.SVGRenderer,
      ]);
      return core as unknown as EChartsMod;
    });
  }
  return echartsReadyPromise;
}

function buildEmbeddedChartOption(
  spec: NEditorChartBlockSpec,
  light: boolean,
  style: CSSStyleDeclaration,
): Record<string, unknown> {
  // The colors of the editor. The fallbacks are for a page without its styles.
  const color = (name: string, onLight: string, onDark: string) =>
    style.getPropertyValue(`--ne-${name}`).trim() || (light ? onLight : onDark);
  const text = color('text', 'rgba(15, 18, 36, 0.88)', 'rgba(255, 255, 255, 0.9)');
  const muted = color('muted', 'rgba(15, 18, 36, 0.68)', 'rgba(255, 255, 255, 0.64)');
  const gridLine = color('border', 'rgba(15, 18, 36, 0.1)', 'rgba(255, 255, 255, 0.1)');
  const accent = color('accent', '#6741d9', '#7b5cf6');
  const blue = color('blue', '#1a5fd0', '#4f8eff');
  const cyan = light ? '#0891b2' : '#22d3ee';
  const green = light ? '#137333' : '#34d399';
  const palette = [accent, blue, cyan, green, '#ec4899', '#fbbf24', '#8b5cf6'];

  const valueFormatter = (value: unknown) => `${String(value)} ${spec.unit ?? ''}`.trim();

  if (spec.chartType === 'donut') {
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', confine: true, valueFormatter },
      series: [
        {
          type: 'pie',
          radius: ['54%', '82%'],
          padAngle: 3,
          itemStyle: { borderRadius: 6 },
          label: { color: text, fontSize: 11 },
          data: spec.labels.map((label, i) => ({
            name: label,
            value: spec.values[i] ?? 0,
            itemStyle: { color: palette[i % palette.length] },
          })),
        },
      ],
    };
  }

  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', confine: true, valueFormatter },
    grid: { top: 18, left: 36, right: 16, bottom: 26 },
    xAxis: {
      type: 'category',
      data: spec.labels,
      boundaryGap: spec.chartType === 'bar',
      axisLine: { lineStyle: { color: gridLine } },
      axisTick: { show: false },
      axisLabel: { color: muted, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: gridLine } },
      axisLabel: { color: muted, fontSize: 11 },
    },
    series: [
      {
        name: spec.title,
        type: spec.chartType === 'bar' ? 'bar' : 'line',
        smooth: spec.chartType !== 'bar' ? 0.4 : false,
        barMaxWidth: 26,
        showSymbol: spec.chartType !== 'bar',
        symbolSize: 6,
        itemStyle: {
          color: accent,
          borderRadius: spec.chartType === 'bar' ? [8, 8, 0, 0] : 0,
        },
        lineStyle: { width: 2.5, color: accent },
        areaStyle:
          spec.chartType === 'area'
            ? { color: accent, opacity: light ? 0.13 : 0.17 }
            : undefined,
        data: spec.values,
      },
    ],
  };
}

/**
 * Live embedded Neural Chart block (`:::chart ... :::`) powered by lazy-loaded ECharts SVG.
 * Lets authors embed live editable charts directly inside Notion/Typora documents.
 */
export const NChartBlockExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'chartBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      spec: {
        default: JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC),
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-spec') ?? JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC),
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-spec': String(attrs['spec'] ?? JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC)),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-chart-block]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const spec = parseChartSpec(String(HTMLAttributes['data-spec'] ?? ''));
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-chart-block': '',
        class: 'n-ed-embed n-ed-embed--chart',
      }),
      ['div', { class: 'n-ed-embed-ssr' }, spec ? `Chart: ${spec.title} (${spec.chartType})` : 'Chart'],
    ];
  },

  addCommands() {
    return {
      insertChartBlock:
        (partial) =>
        ({ commands }) => {
          const merged: NEditorChartBlockSpec = {
            ...DEFAULT_EMBEDDED_CHART_SPEC,
            ...(partial ?? {}),
          };
          return commands.insertContent({
            type: this.name,
            attrs: { spec: JSON.stringify(merged) },
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, getPos }) => {
      const messages = this.options.messages;
      const doc = view.dom.ownerDocument;
      let chart: ReturnType<EChartsMod['init']> | null = null;
      let destroyed = false;

      const title = doc.createElement('strong');
      title.className = 'n-ed-embed-title';
      const typeButton = doc.createElement('button');
      typeButton.type = 'button';
      typeButton.className = 'n-ed-rich-btn n-ed-edit-only';

      const render = (source: string, { preview, setError }: RichBlock) => {
        const spec = parseChartSpec(source);
        setError(spec ? null : messages.chartError);
        preview.hidden = !spec;
        typeButton.hidden = !spec;
        title.textContent = spec?.title ?? '';
        if (!spec) return;
        typeButton.textContent = messages.chartType(spec.chartType);
        preview.setAttribute('role', 'img');
        preview.setAttribute(
          'aria-label',
          `${spec.title}: ${spec.labels
            .map((label, i) => `${label} ${spec.values[i] ?? 0} ${spec.unit ?? ''}`.trim())
            .join(', ')}`,
        );
        loadEmbeddedECharts()
          .then((echarts) => {
            if (destroyed) return;
            chart ??= echarts.init(preview, undefined, { renderer: 'svg' });
            const latest = parseChartSpec(block.source());
            if (latest) {
              const style = getComputedStyle(view.dom);
              chart.setOption(buildEmbeddedChartOption(latest, usesLightTheme(view.dom), style), true);
            }
            chart.resize();
          })
          .catch(() => {
            if (!destroyed && !chart) preview.textContent = messages.missingRenderer('echarts');
          });
      };

      const block = createRichBlock({
        node,
        view,
        getPos,
        messages,
        attribute: 'spec',
        marker: 'data-n-chart-block',
        className: 'n-ed-embed n-ed-embed--chart',
        tag: messages.chart,
        tagClass: 'n-ed-rich-tag--accent',
        sourceLabel: messages.editChart,
        rows: 6,
        previewClass: 'n-ed-embed-chart-canvas',
        validate: (source) => (parseChartSpec(source) ? null : messages.chartError),
        format: formatJson,
        render,
      });
      block.bar.firstElementChild?.after(title, typeButton);

      typeButton.addEventListener('click', () => {
        const spec = parseChartSpec(block.source());
        if (!spec) return;
        const next = CHART_TYPES[(CHART_TYPES.indexOf(spec.chartType) + 1) % CHART_TYPES.length];
        block.commit(JSON.stringify({ ...spec, chartType: next }, null, 2));
      });

      const stop = observeTheme(view, () => render(block.source(), block));
      const resize =
        typeof globalThis.ResizeObserver === 'undefined'
          ? null
          : new globalThis.ResizeObserver(() => chart?.resize());
      resize?.observe(block.preview);

      return block.nodeView({
        destroy: () => {
          destroyed = true;
          stop();
          resize?.disconnect();
          chart?.dispose();
        },
      });
    };
  },
});
