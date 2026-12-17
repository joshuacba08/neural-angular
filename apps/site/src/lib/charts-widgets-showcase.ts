import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  MarkLineComponent,
  PolarComponent,
  TooltipComponent,
} from 'echarts/components';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';
import type { EChartsCoreOption, EChartsType } from 'echarts/core';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  GridComponent,
  PolarComponent,
  TooltipComponent,
  MarkLineComponent,
  SVGRenderer,
  CanvasRenderer,
]);

type BentoTheme = 'dark' | 'light';
type BentoRenderer = 'svg' | 'canvas';
type BentoPalettePreset = 'neural' | 'ocean' | 'emerald';

interface BentoPalette {
  text: string;
  muted: string;
  subtle: string;
  track: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  accent: string;
  blue: string;
  cyan: string;
  green: string;
  pink: string;
  amber: string;
  areaTop: string;
  areaGreenTop: string;
}

function getBentoPalette(theme: BentoTheme, preset: BentoPalettePreset): BentoPalette {
  const base =
    theme === 'light'
      ? {
          text: 'rgba(15, 18, 36, 0.92)',
          muted: 'rgba(15, 18, 36, 0.65)',
          subtle: 'rgba(15, 18, 36, 0.45)',
          track: 'rgba(15, 18, 36, 0.08)',
          grid: 'rgba(15, 18, 36, 0.07)',
          tooltipBg: 'rgba(255, 255, 255, 0.98)',
          tooltipBorder: 'rgba(15, 18, 36, 0.14)',
        }
      : {
          text: 'rgba(255, 255, 255, 0.92)',
          muted: 'rgba(255, 255, 255, 0.62)',
          subtle: 'rgba(255, 255, 255, 0.42)',
          track: 'rgba(255, 255, 255, 0.08)',
          grid: 'rgba(255, 255, 255, 0.06)',
          tooltipBg: 'rgba(14, 15, 26, 0.96)',
          tooltipBorder: 'rgba(255, 255, 255, 0.14)',
        };

  if (preset === 'ocean') {
    return theme === 'light'
      ? {
          ...base,
          accent: '#0068b8',
          blue: '#0068b8',
          cyan: '#0095d9',
          green: '#0077b6',
          pink: '#0b3b8c',
          amber: '#38bdf8',
          areaTop: 'rgba(0, 149, 217, 0.24)',
          areaGreenTop: 'rgba(0, 119, 182, 0.22)',
        }
      : {
          ...base,
          accent: '#0ea5e9',
          blue: '#38bdf8',
          cyan: '#22d3ee',
          green: '#38bdf8',
          pink: '#60a5fa',
          amber: '#7dd3fc',
          areaTop: 'rgba(56, 189, 248, 0.28)',
          areaGreenTop: 'rgba(34, 211, 238, 0.24)',
        };
  }

  if (preset === 'emerald') {
    return theme === 'light'
      ? {
          ...base,
          accent: '#047857',
          blue: '#0d9488',
          cyan: '#14b8a6',
          green: '#047857',
          pink: '#065f46',
          amber: '#34d399',
          areaTop: 'rgba(4, 120, 87, 0.22)',
          areaGreenTop: 'rgba(13, 148, 136, 0.22)',
        }
      : {
          ...base,
          accent: '#10b981',
          blue: '#14b8a6',
          cyan: '#22d3ee',
          green: '#34d399',
          pink: '#059669',
          amber: '#6ee7b7',
          areaTop: 'rgba(52, 211, 153, 0.26)',
          areaGreenTop: 'rgba(20, 184, 166, 0.24)',
        };
  }

  return theme === 'light'
    ? {
        ...base,
        accent: '#6741d9',
        blue: '#2563eb',
        cyan: '#0891b2',
        green: '#16a34a',
        pink: '#db2777',
        amber: '#eab308',
        areaTop: 'rgba(219, 39, 119, 0.22)',
        areaGreenTop: 'rgba(22, 163, 74, 0.24)',
      }
    : {
        ...base,
        accent: '#8b5cf6',
        blue: '#4f8eff',
        cyan: '#22d3ee',
        green: '#34d399',
        pink: '#f43f5e',
        amber: '#fbbf24',
        areaTop: 'rgba(244, 63, 94, 0.26)',
        areaGreenTop: 'rgba(52, 211, 153, 0.28)',
      };
}

function buildWidgetOptions(
  theme: BentoTheme,
  preset: BentoPalettePreset,
): Record<string, EChartsCoreOption> {
  const p = getBentoPalette(theme, preset);
  const tip = {
    trigger: 'axis' as const,
    confine: true,
    backgroundColor: p.tooltipBg,
    borderColor: p.tooltipBorder,
    borderWidth: 1,
    textStyle: { color: p.text, fontSize: 11.5 },
  };

  return {
    'w-kpi-spark': {
      backgroundColor: 'transparent',
      tooltip: tip,
      grid: { top: 8, left: 2, right: 2, bottom: 2 },
      xAxis: { type: 'category', show: false, boundaryGap: false, data: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'] },
      yAxis: { type: 'value', show: false, min: 45 },
      series: [
        {
          type: 'line',
          smooth: 0.45,
          showSymbol: false,
          data: [54, 62, 58, 70, 67, 79, 76, 86, 84, 98],
          lineStyle: { width: 2.5, color: p.pink },
          itemStyle: { color: p.pink },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: p.areaTop },
              { offset: 1, color: 'rgba(0,0,0,0)' },
            ]),
          },
        },
      ],
    },

    'w-spend-capsule': {
      backgroundColor: 'transparent',
      tooltip: { ...tip, axisPointer: { type: 'none' } },
      grid: { top: 14, left: 6, right: 6, bottom: 22 },
      xAxis: {
        type: 'category',
        data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: { type: 'value', show: false, max: 110 },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          showBackground: true,
          backgroundStyle: { color: p.track, borderRadius: 999 },
          itemStyle: { borderRadius: 999 },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: p.blue, type: 'dashed', width: 1.2 },
            label: { show: true, position: 'insideEndTop', formatter: 'MAX', color: p.blue, fontSize: 9.5 },
            data: [{ yAxis: 94 }],
          },
          data: [38, 72, 49, 64, 46, 94, 42, 78, 36, 62, 48, 56].map((v, idx) => ({
            value: v,
            itemStyle: {
              color: idx === 5 ? (theme === 'light' ? p.blue : p.cyan) : theme === 'light' ? '#cbd5e1' : 'rgba(255,255,255,0.16)',
            },
          })),
        },
      ],
    },

    'w-storage-ring': {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', confine: true, backgroundColor: p.tooltipBg, borderColor: p.tooltipBorder, textStyle: { color: p.text, fontSize: 11.5 } },
      series: [
        {
          type: 'pie',
          radius: ['68%', '90%'],
          center: ['50%', '50%'],
          padAngle: 3,
          itemStyle: { borderRadius: 6 },
          label: { show: false },
          data: [
            { value: 52, name: 'Models', itemStyle: { color: p.pink } },
            { value: 38, name: 'Vectors', itemStyle: { color: p.accent } },
            { value: 24, name: 'Media', itemStyle: { color: p.cyan } },
            { value: 34, name: 'Free', itemStyle: { color: p.track } },
          ],
        },
      ],
    },

    'w-teal-capsules': {
      backgroundColor: 'transparent',
      tooltip: { ...tip, axisPointer: { type: 'none' } },
      grid: { top: 8, left: 4, right: 4, bottom: 18 },
      xAxis: {
        type: 'category',
        data: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: { type: 'value', show: false, max: 100 },
      series: [
        {
          type: 'bar',
          barMaxWidth: 10,
          showBackground: true,
          backgroundStyle: { color: p.track, borderRadius: 999 },
          itemStyle: { color: p.green, borderRadius: 999 },
          data: [52, 74, 46, 82, 61, 90, 68],
        },
      ],
    },

    'w-radial-rings': {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', confine: true, backgroundColor: p.tooltipBg, borderColor: p.tooltipBorder, textStyle: { color: p.text, fontSize: 11.5 } },
      polar: { radius: ['34%', '90%'] },
      angleAxis: { max: 100, startAngle: 90, show: false },
      radiusAxis: { type: 'category', data: ['Safari', 'Firefox', 'Chrome'], show: false },
      series: [
        {
          type: 'bar',
          coordinateSystem: 'polar',
          roundCap: true,
          showBackground: true,
          backgroundStyle: { color: p.track },
          barWidth: 8,
          data: [
            { value: 64, itemStyle: { color: p.pink } },
            { value: 82, itemStyle: { color: p.cyan } },
            { value: 94, itemStyle: { color: p.accent } },
          ],
        },
      ],
    },

    'w-split-bars': {
      backgroundColor: 'transparent',
      tooltip: { ...tip, axisPointer: { type: 'none' } },
      grid: { top: 8, left: 4, right: 4, bottom: 18 },
      xAxis: {
        type: 'category',
        data: ['2022', '2023', '2024', '2025', '2026'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: { type: 'value', show: false, max: 100 },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { borderRadius: [6, 6, 0, 0] },
          data: [44, 88, 36, 62, 54].map((v, idx) => ({
            value: v,
            itemStyle: { color: idx === 1 ? p.green : theme === 'light' ? '#cbd5e1' : 'rgba(255,255,255,0.18)' },
          })),
        },
      ],
    },

    'w-split-area': {
      backgroundColor: 'transparent',
      tooltip: tip,
      grid: { top: 6, left: 0, right: 0, bottom: 0 },
      xAxis: { type: 'category', show: false, boundaryGap: false, data: ['1', '2', '3', '4', '5', '6', '7', '8'] },
      yAxis: { type: 'value', show: false, min: 20 },
      series: [
        {
          type: 'line',
          smooth: 0.4,
          showSymbol: false,
          data: [38, 49, 44, 62, 59, 76, 72, 85],
          lineStyle: { width: 2.2, color: p.green },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: p.areaGreenTop },
              { offset: 1, color: 'rgba(0,0,0,0)' },
            ]),
          },
        },
      ],
    },

    'w-intensity-wave': {
      backgroundColor: 'transparent',
      tooltip: tip,
      grid: { top: 6, left: 0, right: 0, bottom: 6 },
      xAxis: { type: 'category', show: false, boundaryGap: false, data: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
      yAxis: { type: 'value', show: false, min: -100, max: 100 },
      series: [
        {
          name: 'Upper Peak',
          type: 'line',
          smooth: 0.45,
          showSymbol: false,
          lineStyle: { width: 0 },
          areaStyle: { color: p.accent, opacity: 0.6 },
          data: [24, 68, 42, 86, 54, 92, 48, 76, 58, 30],
        },
        {
          name: 'Harmonic',
          type: 'line',
          smooth: 0.45,
          showSymbol: false,
          lineStyle: { width: 0 },
          areaStyle: { color: p.pink, opacity: 0.45 },
          data: [18, 40, 72, 46, 80, 52, 74, 44, 66, 22],
        },
        {
          name: 'Lower Mirror',
          type: 'line',
          smooth: 0.45,
          showSymbol: false,
          lineStyle: { width: 0 },
          areaStyle: { color: p.blue, opacity: 0.42 },
          data: [-20, -56, -34, -74, -46, -80, -40, -64, -48, -24],
        },
      ],
    },

    'w-stacked-cols': {
      backgroundColor: 'transparent',
      tooltip: { ...tip, axisPointer: { type: 'shadow' } },
      grid: { top: 8, left: 4, right: 4, bottom: 20 },
      xAxis: {
        type: 'category',
        data: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: { type: 'value', show: false },
      series: [
        {
          name: 'Compute',
          type: 'bar',
          stack: 's',
          barMaxWidth: 16,
          itemStyle: { color: p.accent, borderRadius: [0, 0, 4, 4] },
          data: [38, 46, 30, 52, 42, 24],
        },
        {
          name: 'Storage',
          type: 'bar',
          stack: 's',
          barMaxWidth: 16,
          itemStyle: { color: p.amber, borderRadius: [4, 4, 0, 0] },
          data: [22, 18, 28, 26, 20, 14],
        },
      ],
    },

    'w-branded-area': {
      backgroundColor: 'transparent',
      tooltip: tip,
      grid: { top: 10, left: 2, right: 2, bottom: 18 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: ['2021', '2022', '2023', '2024', '2025', '2026'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: { type: 'value', show: false },
      series: [
        {
          name: 'Americas',
          type: 'line',
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 2, color: p.accent },
          areaStyle: { color: p.accent, opacity: 0.25 },
          data: [42, 64, 58, 78, 71, 92],
        },
        {
          name: 'EMEA',
          type: 'line',
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 2, color: p.green },
          areaStyle: { color: p.green, opacity: 0.22 },
          data: [28, 44, 52, 48, 66, 74],
        },
        {
          name: 'APAC',
          type: 'line',
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 2, color: p.cyan },
          areaStyle: { color: p.cyan, opacity: 0.16 },
          data: [19, 31, 36, 42, 54, 65],
        },
      ],
    },

    'w-fx-rate': {
      backgroundColor: 'transparent',
      tooltip: tip,
      grid: { top: 10, left: 6, right: 6, bottom: 20 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: ['Q1', 'Q2', 'Q3', 'Q4', 'Q1', 'Q2', 'Q3', 'Q4'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: p.subtle, fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        show: false,
        min: 0.84,
        max: 1.0,
      },
      series: [
        {
          name: 'Spot',
          type: 'line',
          smooth: 0.4,
          showSymbol: false,
          lineStyle: { width: 2.2, color: p.pink },
          data: [0.91, 0.94, 0.92, 0.96, 0.93, 0.90, 0.92, 0.95],
        },
        {
          name: '30d Avg',
          type: 'line',
          smooth: 0.4,
          showSymbol: false,
          lineStyle: { width: 2, color: p.blue, type: 'dashed' },
          data: [0.89, 0.91, 0.93, 0.94, 0.95, 0.92, 0.91, 0.93],
        },
      ],
    },

    'w-import-ring': {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        confine: true,
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        textStyle: { color: p.text, fontSize: 11.5 },
      },
      series: [
        {
          type: 'pie',
          radius: ['68%', '88%'],
          center: ['50%', '50%'],
          startAngle: 210,
          padAngle: 3,
          itemStyle: { borderRadius: 6 },
          label: { show: false },
          data: [
            { value: 44, name: 'Synced', itemStyle: { color: p.accent } },
            { value: 29, name: 'Validated', itemStyle: { color: p.pink } },
            { value: 14, name: 'Queued', itemStyle: { color: p.amber } },
            { value: 13, name: 'Pending', itemStyle: { color: p.track } },
          ],
        },
      ],
    },
  };
}

const matrixPresets: Record<string, number[]> = {
  '2024': [
    0, 1, 2, 1, 0, 2, 3, 1, 0, 1,
    1, 2, 3, 2, 1, 0, 2, 4, 2, 1,
    0, 1, 2, 4, 3, 2, 1, 2, 3, 0,
    1, 0, 1, 2, 4, 3, 2, 1, 2, 1,
    0, 2, 3, 1, 2, 4, 3, 2, 0, 1,
    1, 1, 0, 2, 1, 3, 4, 2, 1, 2,
  ],
  '2025': [
    1, 2, 3, 2, 1, 2, 4, 3, 1, 2,
    2, 3, 4, 3, 2, 1, 3, 4, 3, 2,
    1, 2, 3, 4, 4, 3, 2, 3, 4, 1,
    2, 1, 2, 3, 4, 4, 3, 2, 3, 2,
    1, 3, 4, 2, 3, 4, 4, 3, 2, 2,
    2, 2, 1, 3, 2, 4, 4, 3, 2, 3,
  ],
  '2026': [
    2, 3, 4, 3, 2, 3, 4, 4, 2, 3,
    3, 4, 4, 3, 3, 2, 4, 4, 3, 3,
    2, 3, 4, 4, 4, 3, 3, 4, 4, 2,
    3, 2, 3, 4, 4, 4, 3, 3, 4, 3,
    2, 4, 4, 3, 4, 4, 4, 3, 3, 2,
    3, 3, 2, 4, 3, 4, 4, 4, 3, 4,
  ],
};

export function mountWidgetsShowcase(): void {
  const board = document.getElementById('ncw-board');
  if (!board || board.getAttribute('data-mounted') === 'true') return;
  board.setAttribute('data-mounted', 'true');

  const themeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ncw-theme]'));
  const paletteBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ncw-palette]'));
  const rendererBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ncw-renderer]'));
  const chartEls = Array.from(board.querySelectorAll<HTMLDivElement>('[data-ncw-chart]'));
  const codeTriggers = Array.from(board.querySelectorAll<HTMLButtonElement>('[data-ncw-code]'));
  const codeDrawer = document.getElementById('ncw-code-drawer');
  const codeTitle = document.getElementById('ncw-code-title');
  const codeBody = document.getElementById('ncw-code-body');
  const copyBtn = document.getElementById('ncw-copy-btn');
  const yearBtns = Array.from(board.querySelectorAll<HTMLButtonElement>('[data-ncw-year]'));
  const matrixGrid = document.getElementById('ncw-matrix-grid');

  let activeTheme: BentoTheme =
    document.documentElement.getAttribute('data-site-theme') === 'light' ? 'light' : 'dark';
  let activePalette: BentoPalettePreset = 'neural';
  let activeRenderer: BentoRenderer = 'svg';
  const instances = new Map<string, EChartsType>();

  function syncControls(): void {
    board!.setAttribute('data-bento-theme', activeTheme);
    board!.setAttribute('data-bento-palette', activePalette);
    themeBtns.forEach((b) => {
      const on = b.getAttribute('data-ncw-theme') === activeTheme;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    paletteBtns.forEach((b) => {
      const on = b.getAttribute('data-ncw-palette') === activePalette;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    rendererBtns.forEach((b) => {
      const on = b.getAttribute('data-ncw-renderer') === activeRenderer;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderAll(reinit = false): void {
    syncControls();
    const opts = buildWidgetOptions(activeTheme, activePalette);
    for (const el of chartEls) {
      const key = el.getAttribute('data-ncw-chart') || '';
      const option = opts[key];
      if (!option) continue;

      let inst = instances.get(key);
      if (reinit || !inst) {
        inst?.dispose();
        inst = echarts.init(el, undefined, { renderer: activeRenderer });
        instances.set(key, inst);
      }
      inst.setOption(option, { notMerge: true });
      inst.resize();
    }
  }

  function renderMatrix(year: string): void {
    if (!matrixGrid) return;
    const levels = matrixPresets[year] ?? matrixPresets['2026'];
    matrixGrid.innerHTML = levels
      .map((l) => `<span class="ncw-cell" data-l="${l}" title="Level ${l}/4"></span>`)
      .join('');
    yearBtns.forEach((b) => {
      const on = b.getAttribute('data-ncw-year') === year;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  themeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const next = b.getAttribute('data-ncw-theme');
      if (next !== 'dark' && next !== 'light') return;
      activeTheme = next;
      renderAll(false);
    });
  });

  paletteBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const next = b.getAttribute('data-ncw-palette');
      if (next !== 'neural' && next !== 'ocean' && next !== 'emerald') return;
      activePalette = next;
      renderAll(false);
    });
  });

  rendererBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const next = b.getAttribute('data-ncw-renderer');
      if (next !== 'svg' && next !== 'canvas') return;
      if (next === activeRenderer) return;
      activeRenderer = next;
      renderAll(true);
    });
  });

  yearBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const y = b.getAttribute('data-ncw-year') || '2026';
      renderMatrix(y);
    });
  });

  codeTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = btn.getAttribute('data-ncw-title') || 'Angular Widget';
      const code = btn.getAttribute('data-ncw-code') || '';
      if (codeTitle) codeTitle.textContent = `${title} — Angular 22 template`;
      if (codeBody) codeBody.textContent = code;
      if (codeDrawer) {
        codeDrawer.hidden = false;
        codeDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });

  copyBtn?.addEventListener('click', () => {
    const text = codeBody?.textContent || '';
    navigator.clipboard?.writeText(text).then(() => {
      (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
        'Copied Angular widget template!',
      );
    });
  });

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          instances.forEach((inst) => inst.resize());
        })
      : null;
  ro?.observe(board);

  new MutationObserver(() => {
    const siteTheme: BentoTheme =
      document.documentElement.getAttribute('data-site-theme') === 'light' ? 'light' : 'dark';
    if (siteTheme !== activeTheme) {
      activeTheme = siteTheme;
      renderAll(false);
    }
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-site-theme'],
  });

  renderMatrix('2026');
  renderAll(true);
}
