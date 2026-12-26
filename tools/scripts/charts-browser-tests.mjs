import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

/** Application that the tests open. `charts-browser-check.mjs` bundles it. */
export const CHARTS_TEST_APP = `
import '@angular/compiler';
import { Component, LOCALE_ID, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as C from '@neuralangular/angular-charts';

window.C = C;
window.signal = signal;
window.spanish = () => [
  { provide: LOCALE_ID, useValue: 'es' },
  C.provideNChartsMessages(C.N_CHARTS_MESSAGES_ES),
];
window.mount = (template, fields = () => ({}), providers = []) => {
  class Demo {
    instances = [];
    points = [];
    constructor() {
      Object.assign(this, fields());
      window.demo = this;
    }
    chart = (selector = 'n-chart') => window.ng.getComponent(document.querySelector(selector));
    option = (selector) => this.chart(selector).getInstance().getOption();
  }
  Component({
    selector: 'test-app',
    template,
    imports: [
      C.NChart, C.NChartSeries, C.NChartBand, C.NChartAnnotation, C.NChartReferenceLine,
      C.NSyncedCharts, C.NChart3D, C.NChartCard, C.NKpiChartCard, C.NCapsuleBarCard,
      C.NRingQuotaCard, C.NRankedBarCard, C.NActivityMatrixCard,
    ],
  })(Demo);
  return bootstrapApplication(Demo, { providers });
};
`;

const SALES = `<n-chart title="Sales" [categories]="['Jan', 'Feb', 'Mar']" (chartReady)="instances.push($event)"
  (pointClick)="points.push($event)" showDataZoom>
  <n-chart-series name="Shop" type="bar" stack="all" [data]="shop()" />
  <n-chart-series name="Web" type="bar" stack="all" [data]="[4, null, 6]" />
</n-chart>`;

const ready = (page, count = 1) =>
  expect.poll(() => page.evaluate(() => demo.instances.length)).toBe(count);

const TESTS = {
  async 'A new theme or new data keeps the chart and what the person chose'(open) {
    const page = await open();
    await page.evaluate((html) => mount(html, () => ({ shop: signal([1, 2, 3]) })), SALES);
    await ready(page);
    assert.equal(await page.locator('n-chart').getAttribute('title'), null);

    await page.evaluate(() => {
      const chart = demo.chart().getInstance();
      chart.dispatchAction({ type: 'legendUnSelect', name: 'Web' });
      chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
    });
    const state = () =>
      page.evaluate(() => {
        const option = demo.option();
        return {
          web: option.legend[0].selected.Web,
          start: option.dataZoom[0].start,
          data: option.series[0].data,
          text: option.title[0].textStyle.color,
        };
      });
    const before = await state();
    await page.evaluate(() => demo.shop.set([5, 6, 7]));
    await expect.poll(async () => (await state()).data).toEqual([5, 6, 7]);
    await page.evaluate(() => document.documentElement.setAttribute('data-n-theme', 'dark'));
    await expect.poll(async () => (await state()).text).not.toBe(before.text);
    const after = await state();
    assert.equal(after.web, false);
    assert.equal(after.start, 40);
    await ready(page, 1);
  },

  async 'The keyboard reads the values and presses them'(open) {
    const page = await open();
    await page.evaluate((html) => mount(html, () => ({ shop: signal([1, 2, 3]) })), SALES);
    await ready(page);
    const chart = page.getByRole('img', { name: 'Sales' });
    const live = page.locator('n-chart [role=status]');
    await expect(chart).toHaveAccessibleDescription('Use the arrow keys to read the values.');
    await chart.focus();
    await page.keyboard.press('ArrowRight');
    await expect(live).toHaveText('Jan, Shop: 1');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await expect(live).toHaveText('Feb, Web: No value');
    await page.keyboard.press('End');
    await expect(live).toHaveText('Mar, Web: 6');
    await page.keyboard.press('Enter');
    const [point] = await page.evaluate(() => demo.points.map(({ rawEvent, ...rest }) => rest));
    assert.deepEqual(point, { seriesName: 'Web', name: 'Mar', dataIndex: 2, seriesIndex: 1, value: 6 });
    await page.keyboard.press('Escape');
    await expect(live).toHaveText('');
  },

  async 'The data is also a table'(open) {
    const page = await open();
    await page.evaluate((html) => mount(html, () => ({ shop: signal([1000, 2, 3]) })), SALES);
    await expect(page.getByRole('table', { name: 'Sales' }).getByRole('row')).toHaveText([
      'Category Shop Web',
      'Jan 1,000 4',
      'Feb 2 No value',
      'Mar 3 6',
    ].map((text) => new RegExp(`^\\s*${text.replaceAll(' ', '\\s*')}\\s*$`)));
    await page.evaluate(() => demo.shop.set(Array.from({ length: 900 }, (_, i) => i)));
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(5);
    await expect(page.getByRole('row', { name: /^Highest/ })).toContainText('899');
  },

  async 'Raw options use the theme, and a function gets its colors'(open) {
    const page = await open({ theme: 'dark' });
    await page.evaluate(() =>
      mount(
        `<n-chart (chartReady)="instances.push($event)" [options]="raw" [optionOverrides]="{ series: [{ barWidth: 9 }] }" />
         <n-chart class="made" (chartReady)="instances.push($event)" [options]="make" />`,
        () => {
          const raw = {
            title: { text: 'Raw' },
            xAxis: { type: 'category', data: ['a', 'b'] },
            yAxis: {},
            series: [{ type: 'bar', data: [1, 2] }],
          };
          return { raw, make: (palette) => ({ ...raw, color: [palette.series[2]] }) };
        },
      ),
    );
    await ready(page, 2);
    const result = await page.evaluate(() => {
      const palette = demo.chart().activePalette();
      const raw = demo.option();
      return {
        title: raw.title[0].textStyle.color === palette.text,
        line: raw.yAxis[0].splitLine.lineStyle.color === palette.gridLine,
        series: [raw.series[0].type, raw.series[0].barWidth],
        made: demo.option('.made').color[0] === palette.series[2],
      };
    });
    assert.deepEqual(result, { title: true, line: true, series: ['bar', 9], made: true });
    await expect(page.getByRole('img', { name: 'Raw' })).toHaveCount(2);
  },

  async 'Without a theme, the chart can be read on the page'(open) {
    const page = await open({ theme: '', tokens: false, body: 'background:#fff;color:#111' });
    await page.evaluate(() => mount('<n-chart><n-chart-series name="A" [data]="[1, 2]" /></n-chart>'));
    await expect.poll(() => page.evaluate(() => demo.chart().resolvedTheme())).toBe('light');
    await page.evaluate(() => {
      document.body.style.cssText = 'background:#111;color:#eee';
      document.documentElement.className = 'changed';
    });
    await expect.poll(() => page.evaluate(() => demo.chart().resolvedTheme())).toBe('dark');
  },

  async 'A chart with its own theme uses its colors'(open) {
    const page = await open({ theme: 'dark' });
    await page.evaluate(() =>
      mount('<n-chart theme="light" title="Own"><n-chart-series name="A" [data]="[1]" /></n-chart>'),
    );
    const box = page.locator('.n-chart--own-theme');
    await expect(box).toBeVisible();
    const [r] = await box.evaluate((e) => getComputedStyle(e).backgroundColor.match(/\d+/g).map(Number));
    assert.ok(r > 200, `The background is dark: ${r}`);
  },

  async 'The size is the one asked, and the chart shrinks'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`<div id="grid" style="display:grid;grid-template-columns:1fr 1fr;width:800px">
        <n-chart height="90px" (chartReady)="instances.push($event)"><n-chart-series name="A" [data]="[1, 2]" /></n-chart>
        <n-ring-quota-card title="Disk" centerValue="3" [segments]="[{ label: 'Used', value: 3 }]" /></div>`),
    );
    await ready(page);
    assert.equal((await page.locator('.n-chart').first().boundingBox()).height, 90);
    await page.evaluate(() => (document.querySelector('#grid').style.width = '360px'));
    await expect
      .poll(() => page.evaluate(() => demo.chart().getInstance().getWidth()))
      .toBeLessThanOrEqual(180);
    assert.equal(await page.evaluate(() => document.querySelector('#grid').scrollWidth), 360);
  },

  async 'A reference line above the data goes from side to side'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`<n-chart title="Sales" [categories]="['a', 'b']" (chartReady)="instances.push($event)">
        <n-chart-series name="A" type="bar" [data]="[1, 2]" />
        <n-chart-reference-line label="Goal" [value]="40" /></n-chart>`),
    );
    await ready(page);
    const line = page.locator('n-chart path[stroke-dasharray]');
    await expect.poll(async () => (await line.boundingBox())?.width).toBeGreaterThan(850);
    await page.evaluate(() => (document.querySelector('n-chart').style.width = '500px'));
    await expect.poll(async () => (await line.boundingBox()).width).toBeLessThan(500);
    assert.ok((await line.boundingBox()).width > 380);
  },

  async 'Reduced motion also stops raw options'(open) {
    const page = await open({ context: { reducedMotion: 'reduce' } });
    await page.evaluate(() =>
      mount('<n-chart [options]="raw" (chartReady)="instances.push($event)" />', () => ({
        raw: { animation: true, xAxis: { data: ['a'] }, yAxis: {}, series: [{ type: 'bar', data: [1] }] },
      })),
    );
    await ready(page);
    await expect.poll(() => page.evaluate(() => demo.option().animation)).toBe(false);
  },

  async 'Both renderers export both images'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`@for (r of ['canvas', 'svg']; track r) {
        <n-chart [class]="r" [renderer]="r" (chartReady)="instances.push($event)">
          <n-chart-series name="A" [data]="[1, 2]" /></n-chart> }`),
    );
    await ready(page, 2);
    const types = await page.evaluate(() =>
      ['.canvas', '.svg'].flatMap((chart) =>
        [undefined, 'png', 'svg'].map((type) => demo.chart(chart).exportDataUrl(type).slice(0, 14)),
      ),
    );
    const [png, svg] = ['data:image/png', 'data:image/svg'];
    assert.deepEqual(types, [png, png, svg, svg, png, svg]);
    const download = page.waitForEvent('download');
    await page.evaluate(() => demo.chart('.svg').downloadImage('sales'));
    assert.equal((await download).suggestedFilename(), 'sales.png');
  },

  async 'A group connects and leaves its charts'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(
        `<n-synced-charts [group]="group()"><n-chart (chartReady)="instances.push($event)">
          <n-chart-series name="A" [data]="[1]" /></n-chart></n-synced-charts>
         <n-chart class="alone" [syncGroup]="own()"><n-chart-series name="A" [data]="[1]" /></n-chart>`,
        () => ({ group: signal('one'), own: signal('one') }),
      ),
    );
    await ready(page);
    const groups = () =>
      page.evaluate(() => ['n-chart', '.alone'].map((s) => demo.chart(s).getInstance()?.group));
    await expect.poll(groups).toEqual(['one', 'one']);
    await page.evaluate(() => {
      demo.group.set('two');
      demo.own.set(undefined);
    });
    await expect.poll(groups).toEqual(['two', '']);
    await ready(page, 1);
  },

  async 'An empty chart says it, in the language of the application'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(
        `<n-chart><n-chart-series name="A" [data]="data()" /></n-chart>
         <n-ranked-bar-card title="Ranking" [items]="[]" />`,
        () => ({ data: signal([]) }),
        spanish(),
      ),
    );
    await expect(page.locator('n-chart').getByRole('status')).toHaveText('No hay datos');
    await expect(page.locator('n-ranked-bar-card')).toContainText('No hay datos');
    await page.evaluate(() => demo.data.set([1234.5]));
    await expect(page.locator('n-chart').getByRole('status')).toHaveText('');
    await expect(page.locator('n-chart td')).toHaveText('1234,5');
  },

  async 'The chart can be loaded again after an error'(open) {
    const page = await open({ allowErrors: true });
    await page.evaluate(() => {
      window.fails = true;
      return mount('<n-chart><n-chart-series name="A" [data]="[1]" /></n-chart>', undefined, [
        C.provideNeuralCharts({
          loadModules: async () => {
            if (window.fails) throw new Error('Offline');
            return [];
          },
        }),
      ]);
    });
    await expect(page.getByText('The chart could not be loaded.')).toBeVisible();
    await page.evaluate(() => (window.fails = false));
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.locator('.n-chart__canvas svg')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  },

  async 'The cards write their values and their headings'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`<n-kpi-chart-card title="Users" headingLevel="2" value="12" [data]="[1, 3]"><button nChartCardAction>More</button></n-kpi-chart-card>
        <n-ranked-bar-card title="Rate" [valueFormat]="{ style: 'percent' }"
          [items]="[{ label: 'Same', value: 0.4 }, { label: 'Same', value: 0 }, { label: 'C', value: 0.2 }]" />
        <n-ring-quota-card title="Disk" centerValue="8" [segments]="[{ label: 'Used', value: 3, formattedValue: '3 GB' }, { label: 'Free', value: 5 }]" />
        <n-capsule-bar-card title="Week" [categories]="['M', 'T']" [data]="[3, 5]" targetLine="9" />`),
    );
    await expect(page.getByRole('heading', { name: 'Users', level: 2 })).toBeVisible();
    await expect(page.locator('n-kpi-chart-card header').getByRole('button', { name: 'More' })).toBeVisible();
    const rows = page.locator('n-ranked-bar-card').getByRole('listitem');
    await expect(rows).toHaveText([/Same\s*40%/, /Same\s*0%/, /C\s*20%/]);
    const widths = await rows
      .locator('.n-ranked-bars__fill')
      .evaluateAll((bars) => bars.map((bar) => bar.style.width));
    assert.deepEqual(widths, ['100%', '0%', '50%']);
    await expect(page.locator('n-ring-quota-card').getByRole('listitem')).toHaveText([/Used\s*3 GB/, /Free\s*5/]);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const chart = demo.chart('n-capsule-bar-card n-chart').getInstance();
          return chart?.convertToPixel({ yAxisIndex: 0 }, 9) > 0;
        }),
      )
      .toBe(true);
  },

  async 'The periods of the activity matrix are buttons'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`<n-activity-matrix-card title="Releases" [periods]="[
        { label: 'Week', levels: [0, 1, 9], labels: ['Mon: none', 'Tue: 1', 'Wed: 12'] },
        { label: 'Month', levels: [-2, 0] }]" />`),
    );
    const month = page.getByRole('group', { name: 'Period' }).getByRole('button', { name: 'Month' });
    await expect(page.getByRole('img', { name: 'Releases. 2 of 3 with activity' })).toBeVisible();
    await expect(page.locator('[title="Wed: 12"]')).toHaveAttribute('data-level', '4');
    await month.click();
    await expect(month).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('img', { name: 'Releases. 0 of 2 with activity' })).toBeVisible();
  },

  async 'The 3D chart shows its data and moves with the keyboard'(open) {
    const page = await open();
    await page.evaluate(() =>
      mount(`<n-chart-3d title="Visits" type="bar" [autoRotate]="false" [streaming]="false" height="400px"
        [rowLabels]="['Mon', 'Tue']" [columnLabels]="['AM', 'PM']" [values]="[[1, 2], [3, null]]" />`),
    );
    const chart = page.getByRole('img', { name: 'Visits' });
    await expect(page.getByRole('table', { name: 'Visits' }).getByRole('row')).toHaveText([
      /AM\s*PM/, /Mon\s*1\s*2/, /Tue\s*3\s*No value/,
    ]);
    const picture = () => page.locator('n-chart-3d canvas').evaluate((canvas) => canvas.toDataURL());
    await expect(page.locator('n-chart-3d canvas')).toBeVisible();
    const start = await picture();
    await chart.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(picture).not.toBe(start);
    await page.keyboard.press('0');
    await expect.poll(picture).toBe(start);

    const box = await chart.boundingBox();
    const tooltip = page.locator('.n-chart-3d-tooltip');
    await expect(async () => {
      for (let y = 0.2; y < 0.8; y += 0.06) {
        for (let x = 0.2; x < 0.8; x += 0.05) {
          await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
          if (await tooltip.count()) return;
        }
      }
      throw new Error('No value has a tooltip.');
    }).toPass();
    await expect(tooltip).toHaveText(/(Mon|Tue), (AM|PM)\s*[123]/);
  },

  async 'A still 3D chart draws nothing, and the wheel moves the page'(open) {
    const page = await open({ context: { reducedMotion: 'reduce' } });
    await page.evaluate(() => {
      window.frames3d = 0;
      const request = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (run) => request((time) => { window.frames3d++; run(time); });
      return mount('<n-chart-3d title="Globe" type="globe" height="400px" /><div style="height:3000px"></div>');
    });
    await expect(page.locator('n-chart-3d canvas')).toBeVisible();
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => window.frames3d);
    await page.waitForTimeout(400);
    assert.ok((await page.evaluate(() => window.frames3d)) - before <= 1);
    await page.mouse.move(300, 200);
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  },

  async 'Without WebGL2, the 3D chart is drawn too'(open) {
    const page = await open();
    await page.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type === 'webgl2' ? null : get.call(this, type, ...rest);
      };
      return mount('<n-chart-3d type="surface" [autoRotate]="false" [streaming]="false" height="300px" />');
    });
    await expect
      .poll(() =>
        page.locator('n-chart-3d canvas').evaluate((canvas) => {
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          const colors = new Set();
          for (let i = 0; i < data.length; i += 400) colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
          return colors.size;
        }),
      )
      .toBeGreaterThan(50);
  },
};

export async function runChartsBrowserTests({ browser, css, script, only = '' }) {
  const open =
    (contexts, errors) =>
    async ({ theme = 'light', tokens = true, body = '', context = {}, allowErrors = false } = {}) => {
      const owner = await browser.newContext({ viewport: { width: 1000, height: 800 }, ...context });
      contexts.push(owner);
      const page = await owner.newPage();
      if (!allowErrors) {
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
          // The software renderer of the tests warns about its speed.
          if (['error', 'warning'].includes(message.type()) && !/GL Driver|WebGL/.test(message.text())) {
            errors.push(message.text());
          }
        });
      }
      await page.route('http://charts.test/**', (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="en" ${theme && `data-n-theme="${theme}"`}><title>Charts</title>
            <style>${tokens ? css : ''} body { margin: 0; ${body} }</style><test-app></test-app></html>`,
        }),
      );
      await page.goto('http://charts.test/');
      await page.addScriptTag({ content: script });
      return page;
    };

  const pending = Object.entries(TESTS).filter(([name]) => name.includes(only));
  const failures = [];
  const total = pending.length;
  const worker = async () => {
    for (let next = pending.shift(); next; next = pending.shift()) {
      const [name, test] = next;
      const contexts = [];
      const errors = [];
      try {
        await test(open(contexts, errors));
        assert.deepEqual(errors, [], 'The page had errors.');
        console.log(`✓ ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`✗ ${name}\n${error.stack}`);
      }
      await Promise.all(contexts.map((context) => context.close()));
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (failures.length > 0) throw new Error(`${failures.length} of ${total} charts tests failed.`);
  console.log(`${total} charts browser tests passed.`);
}
