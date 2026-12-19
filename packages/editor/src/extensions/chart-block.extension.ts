import { Node, mergeAttributes } from '@tiptap/core';

import type { NEditorChartBlockSpec } from '../types.js';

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

function safeParseChartSpec(raw: string | null | undefined): NEditorChartBlockSpec {
  if (!raw) return { ...DEFAULT_EMBEDDED_CHART_SPEC };
  try {
    const parsed = JSON.parse(raw) as Partial<NEditorChartBlockSpec>;
    const chartType =
      parsed.chartType === 'bar' ||
      parsed.chartType === 'line' ||
      parsed.chartType === 'donut' ||
      parsed.chartType === 'area'
        ? parsed.chartType
        : 'area';
    return {
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : DEFAULT_EMBEDDED_CHART_SPEC.title,
      chartType,
      labels: Array.isArray(parsed.labels) && parsed.labels.length > 0 ? parsed.labels.map(String) : [...DEFAULT_EMBEDDED_CHART_SPEC.labels],
      values: Array.isArray(parsed.values) && parsed.values.length > 0 ? parsed.values.map(Number) : [...DEFAULT_EMBEDDED_CHART_SPEC.values],
      unit: typeof parsed.unit === 'string' ? parsed.unit : 'req/s',
    };
  } catch {
    return { ...DEFAULT_EMBEDDED_CHART_SPEC };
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

function buildEmbeddedChartOption(spec: NEditorChartBlockSpec, light: boolean): Record<string, unknown> {
  const text = light ? 'rgba(15, 18, 36, 0.88)' : 'rgba(255, 255, 255, 0.9)';
  const subtle = light ? 'rgba(15, 18, 36, 0.5)' : 'rgba(255, 255, 255, 0.48)';
  const gridLine = light ? 'rgba(15, 18, 36, 0.08)' : 'rgba(255, 255, 255, 0.07)';
  const accent = light ? '#6741d9' : '#7b5cf6';
  const blue = light ? '#1a5fd0' : '#4f8eff';
  const cyan = light ? '#0891b2' : '#22d3ee';
  const green = light ? '#137333' : '#34d399';
  const palette = [accent, blue, cyan, green, '#ec4899', '#fbbf24', '#8b5cf6'];

  if (spec.chartType === 'donut') {
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', confine: true },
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
    tooltip: { trigger: 'axis', confine: true },
    grid: { top: 18, left: 36, right: 16, bottom: 26 },
    xAxis: {
      type: 'category',
      data: spec.labels,
      boundaryGap: spec.chartType === 'bar',
      axisLine: { lineStyle: { color: gridLine } },
      axisTick: { show: false },
      axisLabel: { color: subtle, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: gridLine } },
      axisLabel: { color: subtle, fontSize: 11 },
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
            ? { color: light ? 'rgba(103, 65, 217, 0.18)' : 'rgba(123, 92, 246, 0.24)' }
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
export const NChartBlockExtension = Node.create({
  name: 'chartBlock',
  group: 'block',
  atom: true,
  selectable: true,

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
    const spec = safeParseChartSpec(String(HTMLAttributes['data-spec'] ?? ''));
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-chart-block': '',
        class: 'n-ed-embed n-ed-embed--chart',
      }),
      ['div', { class: 'n-ed-embed-ssr' }, `Chart: ${spec.title} (${spec.chartType})`],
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
      const doc = view.dom.ownerDocument;
      let currentRaw = String(node.attrs['spec'] ?? JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC));
      let editing = false;
      let chartInst: ReturnType<EChartsMod['init']> | null = null;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-chart-block', '');
      dom.className = 'n-ed-embed n-ed-embed--chart';
      dom.contentEditable = 'false';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-rich-bar';

      const leftGroup = doc.createElement('div');
      leftGroup.className = 'n-ed-embed-title-group';

      const badge = doc.createElement('span');
      badge.className = 'n-ed-rich-tag n-ed-rich-tag--accent';
      badge.textContent = 'LIVE <N-CHART>';

      const titleSpan = doc.createElement('strong');
      titleSpan.className = 'n-ed-embed-title';

      leftGroup.append(badge, titleSpan);

      const controls = doc.createElement('div');
      controls.className = 'n-ed-embed-controls';

      const typeCycleBtn = doc.createElement('button');
      typeCycleBtn.type = 'button';
      typeCycleBtn.className = 'n-ed-rich-btn';

      const editBtn = doc.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'n-ed-rich-btn';
      editBtn.textContent = 'Edit JSON';

      controls.append(typeCycleBtn, editBtn);
      bar.append(leftGroup, controls);

      const canvas = doc.createElement('div');
      canvas.className = 'n-ed-embed-chart-canvas';

      const editWrap = doc.createElement('div');
      editWrap.className = 'n-ed-rich-edit';
      editWrap.hidden = true;

      const textarea = doc.createElement('textarea');
      textarea.className = 'n-ed-rich-textarea';
      textarea.rows = 6;
      textarea.spellcheck = false;

      editWrap.append(textarea);
      dom.append(bar, canvas, editWrap);

      const isLight = () => {
        const edRoot = dom.closest('.n-ed-root');
        const edTheme = edRoot?.getAttribute('data-editor-theme');
        if (edTheme === 'paper' || edTheme === 'sepia') return true;
        if (edTheme === 'neural' || edTheme === 'nord' || edTheme === 'obsidian') return false;
        const rootEl = doc.documentElement;
        return (
          rootEl.getAttribute('data-site-theme') === 'light' ||
          rootEl.getAttribute('data-n-theme') === 'light' ||
          rootEl.classList.contains('n-theme-light')
        );
      };

      const renderChart = () => {
        const spec = safeParseChartSpec(currentRaw);
        titleSpan.textContent = spec.title;
        typeCycleBtn.textContent = `Type: ${spec.chartType}`;
        void loadEmbeddedECharts()
          .then((echarts) => {
            if (!chartInst) {
              chartInst = echarts.init(canvas, undefined, { renderer: 'svg' });
            }
            chartInst.setOption(buildEmbeddedChartOption(spec, isLight()), true);
            chartInst.resize();
          })
          .catch(() => {
            canvas.textContent = `Chart preview (${spec.title})`;
          });
      };

      const commitRaw = (nextRaw: string) => {
        currentRaw = nextRaw;
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          const tr = view.state.tr.setNodeMarkup(pos, undefined, { spec: nextRaw });
          view.dispatch(tr);
        }
        renderChart();
      };

      typeCycleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const spec = safeParseChartSpec(currentRaw);
        const order: Array<NEditorChartBlockSpec['chartType']> = ['area', 'bar', 'line', 'donut'];
        const nextType = order[(order.indexOf(spec.chartType) + 1) % order.length];
        const nextJson = JSON.stringify({ ...spec, chartType: nextType }, null, 2);
        textarea.value = nextJson;
        commitRaw(nextJson);
      });

      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        editing = !editing;
        editWrap.hidden = !editing;
        editBtn.textContent = editing ? 'Done' : 'Edit JSON';
        if (editing) {
          textarea.value = JSON.stringify(safeParseChartSpec(currentRaw), null, 2);
          textarea.focus();
        }
      });

      textarea.addEventListener('input', () => {
        try {
          JSON.parse(textarea.value);
          commitRaw(textarea.value);
        } catch {
          // Wait until valid JSON before dispatching
        }
      });

      textarea.addEventListener('keydown', (e) => e.stopPropagation());

      const observer =
        typeof MutationObserver !== 'undefined'
          ? new MutationObserver(() => renderChart())
          : null;
      observer?.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['data-site-theme', 'data-n-theme', 'class'],
      });
      const edRootEl = view.dom.closest('.n-ed-root');
      if (edRootEl) {
        observer?.observe(edRootEl, {
          attributes: true,
          attributeFilter: ['data-editor-theme'],
        });
      }

      const ro =
        typeof globalThis.ResizeObserver !== 'undefined'
          ? new globalThis.ResizeObserver(() => chartInst?.resize())
          : null;
      ro?.observe(canvas);

      renderChart();

      return {
        dom,
        stopEvent: (e) => editWrap.contains(e.target as globalThis.Node),
        ignoreMutation: () => true,
        destroy: () => {
          observer?.disconnect();
          ro?.disconnect();
          chartInst?.dispose();
          chartInst = null;
        },
        update: (updated) => {
          if (updated.type !== this.type) return false;
          const nextSpec = String(updated.attrs['spec'] ?? '');
          if (nextSpec !== currentRaw) {
            currentRaw = nextSpec;
            renderChart();
          }
          return true;
        },
      };
    };
  },
});
