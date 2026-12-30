import assert from 'node:assert/strict';
import { devices, expect } from '@playwright/test';

/** Application that the tests open. `flow-external-consumer-check.mjs` bundles it. */
export const FLOW_TEST_APP = `
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as F from '@neuralangular/angular-flow';

const options = new URLSearchParams(location.search);
const panels = options.has('bare')
  ? ''
  : '<n-flow-controls /><n-flow-minimap /><n-flow-payload-inspector />' +
    '<n-flow-execution-bar stepIntervalMs="150" />';
class Demo {
  flow = () => window.ng.getComponent(document.querySelector('n-flow'));
  nodes = signal([
    { id: 'a', type: 'input', position: { x: 40, y: 60 }, data: { label: 'Alpha' } },
    { id: 'b', position: { x: 340, y: 60 }, data: { label: 'Beta' } },
    { id: 'c', type: 'output', position: { x: 340, y: 260 }, data: { label: 'Gamma' } },
  ]);
  edges = signal([{ id: 'ab', source: 'a', target: 'b', label: 'yes', markerEnd: 'arrowclosed' }]);
  locked = signal(false);
  grid = signal(false);
  panOnScroll = signal(false);
  canvas = options.has('canvas');
  items = Array.from({ length: 12 }, (_, i) => ({
    id: 'item' + i, label: 'Item ' + i, defaultData: { label: 'Item ' + i },
  }));
  constructor() { window.demo = this; }
}
Component({
  selector: 'test-app',
  imports: [
    F.NFlowComponent, F.NFlowControlsComponent, F.NFlowQuickAddComponent, F.NFlowMiniMapComponent,
    F.NFlowPayloadInspectorComponent, F.NFlowExecutionBarComponent, F.NFlowNodeTemplateDirective,
    F.NFlowNodeResizerComponent, F.NFlowNodeToolbarComponent, F.NFlowHandleComponent,
  ],
  template: \`
    <button>Before</button>
    <n-flow [(nodes)]="nodes" [(edges)]="edges" [interactive]="!locked()" [snapToGrid]="grid()"
      [panOnScroll]="panOnScroll()" [canvasEdgeLayer]="canvas">
      <ng-template nFlowNodeTemplate="photo" let-node="node">
        <n-flow-node-resizer keepAspectRatio />
        <img alt="Photo" width="120" height="60" src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>">
      </ng-template>
      <ng-template nFlowNodeTemplate="box" let-node="node">
        <n-flow-node-resizer />
        <n-flow-node-toolbar><button>One</button><button>Two</button></n-flow-node-toolbar>
        <n-flow-handle type="source" id="more" />
        <div class="scroller" style="height:60px;overflow:auto"><div style="height:400px">Long</div></div>
      </ng-template>
      \${panels}
      <n-flow-quick-add [items]="items" />
    </n-flow>
    <button>After</button>\`,
})(Demo);
bootstrapApplication(Demo, {
  providers: options.has('es') ? [F.provideNFlowMessages(F.N_FLOW_MESSAGES_ES)] : [],
});
`;

/** Runs the tests of the behavior that needs a browser. */
export async function runFlowBrowserTests({ browser, script, css }) {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 700 },
  });
  const errors = [];

  async function open(query = '', from = context) {
    const page = await from.newPage();
    page.setDefaultTimeout(3000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('http://flow.test/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
          <style>${css} body{margin:0} n-flow.nf-flow{height:600px}</style><test-app></test-app></html>`,
      }),
    );
    await page.goto('http://flow.test/?' + query);
    await page.addScriptTag({ content: script });
    await page.locator('.nf-node').first().waitFor();
    return page;
  }

  const canvas = (page) => page.locator('n-flow');
  const node = (page, id) => page.locator(`[data-node-id="${id}"]`);
  const nodes = (page) => page.evaluate(() => window.demo.nodes());
  const edges = (page) => page.evaluate(() => window.demo.edges());
  const position = async (page, id) =>
    (await nodes(page)).find((item) => item.id === id).position;
  const announced = (page, text) =>
    expect(page.locator('n-flow > [role="status"]')).toContainText(text);
  const viewport = (page) =>
    page.evaluate(() => window.demo.flow().store.viewport());
  const center = async (locator) => {
    const box = await locator.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  const tests = {
    async 'Tab goes through the nodes and leaves the canvas'() {
      const page = await open('bare');
      await page.getByRole('button', { name: 'Before' }).focus();
      await page.keyboard.press('Tab');
      await expect(canvas(page)).toBeFocused();
      for (const [id, label] of [
        ['a', 'Alpha'],
        ['b', 'Beta'],
        ['c', 'Gamma'],
      ]) {
        await page.keyboard.press('Tab');
        await announced(page, label);
        await expect(canvas(page)).toHaveAttribute(
          'aria-activedescendant',
          await node(page, id).getAttribute('id'),
        );
      }
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'yes' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(canvas(page)).toBeFocused();
      for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
      await expect(page.getByRole('button', { name: 'Before' })).toBeFocused();
    },

    async 'the keyboard brings a node into view'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.update((list) =>
          list.map((item) =>
            item.id === 'c'
              ? { ...item, position: { x: 1700, y: 900 } }
              : item,
          ),
        ),
      );
      await canvas(page).focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
      await expect(node(page, 'c')).toBeInViewport({ ratio: 1 });
    },

    async 'keys of a control do not edit the graph'() {
      const page = await open();
      await node(page, 'b').click();
      await page.getByRole('button', { name: 'Zoom in' }).focus();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Delete');
      assert.deepEqual(await position(page, 'b'), { x: 340, y: 60 });
      await page.keyboard.press('ArrowRight');
      await expect(
        page.getByRole('button', { name: /Reset zoom/ }),
      ).toBeFocused();
    },

    async 'a held arrow key is one step to undo'() {
      const page = await open('bare');
      await node(page, 'b').click();
      for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
      assert.deepEqual(await position(page, 'b'), { x: 420, y: 60 });
      await page.keyboard.press('Control+z');
      assert.deepEqual(await position(page, 'b'), { x: 340, y: 60 });
    },

    async 'the keyboard connects two nodes'() {
      const page = await open('bare');
      await node(page, 'a').click();
      await page.keyboard.press('c');
      await announced(page, 'Connect Alpha to Beta, 1 of 2');
      await page.keyboard.press('Tab');
      await announced(page, 'Connect Alpha to Gamma, 2 of 2');
      await page.keyboard.press('Escape');
      await announced(page, 'Connection cancelled');
      assert.equal((await edges(page)).length, 1);
      await page.keyboard.press('c');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await announced(page, 'Connected Alpha to Gamma');
      const added = (await edges(page))[1];
      assert.deepEqual([added.source, added.target], ['a', 'c']);

      await page.keyboard.press('e');
      await announced(page, 'Selected connection yes: Alpha to Beta, 1 of 2');
      await page.keyboard.press('e');
      await announced(page, 'Selected connection Alpha to Gamma, 2 of 2');
      await page.keyboard.press('Delete');
      await announced(page, 'Deleted 0 nodes and 1 connection');
      assert.deepEqual(
        (await edges(page)).map((edge) => edge.id),
        ['ab'],
      );
    },

    async 'quick add works without a pointer'() {
      const page = await open();
      await canvas(page).focus();
      await page.keyboard.press('/');
      const search = page.getByRole('combobox');
      await expect(search).toBeFocused();
      for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowDown');
      const option = page.getByRole('option', { name: 'Item 9' });
      await expect(search).toHaveAttribute(
        'aria-activedescendant',
        await option.getAttribute('id'),
      );
      await expect(option).toBeInViewport({ ratio: 1 });
      await search.fill('zzz');
      await page.keyboard.press('Escape');
      await expect(canvas(page)).toBeFocused();
      await page.keyboard.press('Control+k');
      await expect(search).toHaveValue('');
      await search.fill('item 3');
      await page.keyboard.press('Enter');
      await expect(canvas(page)).toBeFocused();
      const selected = (await nodes(page)).filter((item) => item.selected);
      assert.deepEqual(
        selected.map((item) => item.data.label),
        ['Item 3'],
      );

      await page.evaluate(() => window.demo.locked.set(true));
      await expect(canvas(page)).toHaveClass(/nf-flow--locked/);
      await page.keyboard.press('/');
      await expect(search).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    },

    async 'the inspector opens and closes with the keyboard'() {
      const page = await open();
      await page.evaluate(() => {
        const payload = { big: 10n };
        payload.self = payload;
        const { store } = window.demo.flow();
        store.setNodeExecution('b', {
          status: 'success',
          latencyMs: 12345,
          outputPayload: payload,
        });
      });
      const pill = node(page, 'b').getByRole('button');
      await expect(pill).toContainText('12.3s');
      await pill.focus();
      await page.keyboard.press('Enter');
      const inspector = page.getByRole('complementary', {
        name: 'Payload Inspector',
      });
      await expect(inspector).toContainText('Beta');
      await expect(inspector).toContainText('[Circular]');
      await inspector.getByRole('button', { name: 'Copy' }).click();
      await expect(
        inspector.getByRole('button', { name: 'Not copied' }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(inspector).toHaveCount(0);
      await expect(pill).toBeFocused();
    },

    async 'an edge end moves to another node'() {
      const page = await open('bare');
      await page.getByRole('button', { name: 'yes' }).click();
      const grip = await center(
        page.locator('.nf-edge__reconnect-handle').last(),
      );
      const target = await center(
        node(page, 'c').locator('.nf-handle--target'),
      );
      await page.mouse.move(grip.x, grip.y);
      await page.mouse.down();
      await page.mouse.move(grip.x - 20, grip.y + 40, { steps: 3 });
      await page.mouse.move(target.x, target.y, { steps: 5 });
      await page.mouse.up();
      assert.equal((await edges(page))[0].target, 'c');
    },

    async 'a click on one of several selected nodes leaves only that one'() {
      const page = await open('bare');
      await node(page, 'a').click();
      await node(page, 'b').click({ modifiers: ['Shift'] });
      await expect(page.locator('.nf-node--selected')).toHaveCount(2);
      await node(page, 'b').click();
      await expect(page.locator('.nf-node--selected')).toHaveCount(1);
      await expect(node(page, 'b')).toHaveClass(/nf-node--selected/);
    },

    async 'the canvas pans while a node is dragged next to its side'() {
      const page = await open('bare');
      const from = await center(node(page, 'b'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(990, from.y, { steps: 5 });
      await expect
        .poll(async () => (await viewport(page)).x)
        .toBeLessThan(-100);
      await page.mouse.up();
      const stopped = await viewport(page);
      const box = await node(page, 'b').boundingBox();
      // The node is still under the pointer.
      assert.ok(Math.abs(box.x + box.width / 2 - 990) < 20, String(box.x));
      await page.waitForTimeout(80);
      assert.deepEqual(await viewport(page), stopped);
    },

    async 'an image does not take the drag from its node'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.set([
          {
            id: 'p',
            type: 'photo',
            position: { x: 200, y: 200 },
            width: 200,
            height: 100,
            data: {},
          },
        ]),
      );
      const image = await center(page.getByAltText('Photo'));
      await page.mouse.move(image.x, image.y);
      await page.mouse.down();
      await page.mouse.move(image.x + 60, image.y + 40, { steps: 6 });
      await page.mouse.up();
      assert.deepEqual(await position(page, 'p'), { x: 260, y: 240 });
    },

    async 'a corner resizes from the keyboard and keeps the other side'() {
      const page = await open('bare');
      await page.evaluate(() => {
        window.demo.nodes.set([
          {
            id: 'p',
            type: 'photo',
            selected: true,
            position: { x: 200, y: 200 },
            width: 200,
            height: 100,
            data: {},
          },
        ]);
      });
      await page.getByRole('button', { name: /top left/ }).focus();
      await page.keyboard.press('ArrowLeft');
      let [photo] = await nodes(page);
      assert.deepEqual(
        [photo.position, photo.width, photo.height],
        [{ x: 184, y: 192 }, 216, 108],
      );
      await page.evaluate(() => {
        window.demo.grid.set(true);
        window.demo.nodes.set([
          {
            id: 'x',
            type: 'box',
            selected: true,
            position: { x: 205, y: 205 },
            width: 200,
            height: 100,
            data: {},
          },
        ]);
      });
      // The corner of the first node is on the page until Angular draws this one.
      const corner = await center(
        node(page, 'x').locator('.nf-resizer__handle--nw'),
      );
      await page.mouse.move(corner.x, corner.y);
      await page.mouse.down();
      await page.mouse.move(corner.x - 20, corner.y - 20, { steps: 3 });
      await page.mouse.up();
      [photo] = await nodes(page);
      assert.equal(photo.position.x % 16, 0);
      assert.equal(photo.position.x + photo.width, 405);
      assert.equal(photo.position.y + photo.height, 305);
    },

    async 'Enter goes into a node and Escape comes back'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.set([
          {
            id: 'x',
            type: 'box',
            position: { x: 200, y: 200 },
            width: 200,
            height: 100,
            data: { title: 'Box' },
          },
        ]),
      );
      await canvas(page).focus();
      await page.keyboard.press('Tab');
      await expect(
        page.getByRole('toolbar', { name: 'Node actions' }),
      ).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'One' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(canvas(page)).toBeFocused();
      await expect(node(page, 'x')).toHaveClass(/nf-node--selected/);
      // The handle of a template belongs to its node too.
      const handles = await page.evaluate(() =>
        [...window.demo.flow().store.handles().values()].map((item) => [
          item.nodeId,
          item.id,
        ]),
      );
      assert.deepEqual(handles, [['x', 'more']]);
    },

    async 'the wheel scrolls what is inside, zooms, or pans'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.set([
          {
            id: 'x',
            type: 'box',
            position: { x: 200, y: 200 },
            width: 200,
            height: 100,
            data: {},
          },
        ]),
      );
      const box = await center(page.locator('.scroller'));
      await page.mouse.move(box.x, box.y);
      await page.mouse.wheel(0, 50);
      await expect
        .poll(() => page.locator('.scroller').evaluate((el) => el.scrollTop))
        .toBeGreaterThan(0);
      assert.equal((await viewport(page)).zoom, 1);
      await page.mouse.move(800, 500);
      await page.mouse.wheel(0, 100);
      await expect.poll(async () => (await viewport(page)).zoom).toBeLessThan(1);
      const { zoom } = await viewport(page);
      await page.evaluate(() => window.demo.panOnScroll.set(true));
      await page.waitForTimeout(50);
      const before = await viewport(page);
      await page.mouse.wheel(30, 40);
      await expect
        .poll(async () => (await viewport(page)).y)
        .toBe(before.y - 40);
      assert.equal((await viewport(page)).x, before.x - 30);
      assert.equal((await viewport(page)).zoom, zoom);
    },

    async 'two fingers zoom, also over a node'() {
      const phone = await browser.newContext({ ...devices['Pixel 7'] });
      const page = await open('bare', phone);
      const input = await phone.newCDPSession(page);
      const touch = (type, points) =>
        input.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: points.map(([x, y], id) => ({ x, y, id })),
        });
      const start = await center(node(page, 'a'));
      const other = { x: start.x + 60, y: start.y + 150 };
      await touch('touchStart', [[start.x, start.y]]);
      await touch('touchStart', [
        [start.x, start.y],
        [other.x, other.y],
      ]);
      const middle = await page.evaluate(
        ([x, y]) => window.demo.flow().store.screenToFlowPosition({ x, y }),
        [(start.x + other.x) / 2, (start.y + other.y) / 2],
      );
      await touch('touchMove', [
        [start.x - 30, start.y - 75],
        [other.x + 30, other.y + 75],
      ]);
      await expect
        .poll(async () => (await viewport(page)).zoom)
        .toBeCloseTo(2, 1);
      const after = await page.evaluate(
        ([x, y]) => window.demo.flow().store.screenToFlowPosition({ x, y }),
        [(start.x + other.x) / 2, (start.y + other.y) / 2],
      );
      assert.ok(Math.hypot(after.x - middle.x, after.y - middle.y) < 1);
      await touch('touchEnd', []);
      assert.deepEqual(await position(page, 'a'), { x: 40, y: 60 });
      await phone.close();
    },

    async 'the minimap moves the view from where the pointer takes it'() {
      const page = await open();
      const view = await page.locator('.nf-minimap__viewport').boundingBox();
      const grab = { x: view.x + 12, y: view.y + 12 };
      const before = await viewport(page);
      await page.mouse.move(grab.x, grab.y);
      await page.mouse.down();
      const taken = await viewport(page);
      assert.ok(Math.abs(taken.x - before.x) < 1, 'a press does not jump');
      await page.mouse.move(grab.x + 10, grab.y, { steps: 5 });
      const first = (await viewport(page)).x;
      await page.mouse.move(grab.x + 20, grab.y, { steps: 5 });
      const second = (await viewport(page)).x;
      await page.mouse.up();
      assert.ok(first < before.x);
      // The scale of the map does not change during the drag.
      assert.ok(Math.abs(second - first - (first - before.x)) < 2);
    },

    async 'edges on the shared canvas select, follow the theme and have arrows'() {
      const page = await open('bare&canvas');
      const pixel = (x, y) =>
        page.evaluate(
          ([px, py]) => {
            const el = document.querySelector('canvas');
            const box = el.getBoundingClientRect();
            const scale = el.width / box.width;
            return [
              ...el
                .getContext('2d')
                .getImageData(
                  Math.round((px - box.x) * scale),
                  Math.round((py - box.y) * scale),
                  1,
                  1,
                ).data,
            ];
          },
          [x, y],
        );
      const from = await center(node(page, 'a').locator('.nf-handle--source'));
      const to = await center(node(page, 'b').locator('.nf-handle--target'));
      await page.evaluate(() =>
        document.body.setAttribute(
          'style',
          '--unused:1',
        ),
      );
      await page.addStyleTag({
        content: 'n-flow.nf-flow { --nf-edge-stroke: rgb(0, 128, 0); }',
      });
      await page.evaluate(() => document.body.classList.add('n-theme-light'));
      await expect
        .poll(async () => (await pixel(from.x + 14, from.y)).slice(0, 3))
        .toEqual([0, 128, 0]);
      const arrow = await pixel(to.x - 8, to.y + 3);
      assert.ok(arrow[3] > 0, 'arrow at the end');
      await page.mouse.click(from.x + 16, from.y + 3);
      await expect
        .poll(async () => (await edges(page))[0].selected)
        .toBe(true);
      await expect(page.locator('.nf-edge__reconnect-handle')).toHaveCount(2);
      await page.mouse.click(700, 500);
      await expect
        .poll(async () => (await edges(page))[0].selected)
        .toBeFalsy();
    },

    async 'a light theme gives its surfaces and text to the canvas'() {
      const page = await open('bare');
      const colors = () =>
        page.evaluate(() =>
          ['--nf-bg', '--nf-surface', '--nf-text', '--nf-text-muted'].map((name) =>
            getComputedStyle(document.querySelector('n-flow')).getPropertyValue(name).trim(),
          ),
        );
      await page.evaluate(() =>
        document.documentElement.setAttribute('data-n-theme', 'light'),
      );
      // Without Angular UI, it has its own light colors.
      assert.deepEqual(await colors(), ['#f6f8fc', '#ffffff', '#0f172a', '#475569']);
      const theme = ['#f7f3ea', '#fffdf7', '#2b2118', '#5b4a3a'];
      await page.evaluate((values) => {
        ['--n-bg-canvas', '--n-surface-1', '--n-text-1', '--n-text-2'].forEach((name, index) =>
          document.documentElement.style.setProperty(name, values[index]),
        );
      }, theme);
      assert.deepEqual(await colors(), theme);
      await expect(canvas(page)).toHaveCSS('background-color', 'rgb(247, 243, 234)');
    },

    async 'the name of each person can be read over their color'() {
      const page = await open('bare');
      const read = (selector) =>
        page.locator(selector).evaluate((element) => {
          const context = document.createElement('canvas').getContext('2d');
          const { color, backgroundColor } = getComputedStyle(element);
          const [text, back] = [color, backgroundColor].map((css) => {
            context.fillStyle = css;
            context.fillRect(0, 0, 1, 1);
            return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
          });
          const [light, dark] = [text, back]
            .map((rgb) => {
              const [r, g, b] = rgb.map((channel) => {
                const part = channel / 255;
                return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
            })
            .sort((first, second) => second - first);
          return { text: text.join(), back: back.join(), contrast: light / dark };
        });
      const colors = {
        '#1e3a8a': ['30,58,138', '255,255,255'],
        '#f59e0b': ['245,158,11', '0,0,0'],
        '#7b5cf6': ['123,92,246', '0,0,0'],
        '#6741d9': ['103,65,217', '255,255,255'],
        '#7f7f7f': ['127,127,127', '0,0,0'],
        '#fff': ['255,255,255', '0,0,0'],
        '#000': ['0,0,0', '255,255,255'],
        'oklch(0.7 0.15 180)': [],
      };
      for (const [color, [back, text]] of Object.entries(colors)) {
        await page.evaluate(
          (value) =>
            window.demo.flow().store.upsertRemotePeer({
              peerId: 'ana',
              name: value,
              color: value,
              cursor: { x: 200, y: 200 },
              selectedNodeIds: ['a'],
              lastSeen: Date.now(),
            }),
          color,
        );
        for (const selector of ['.nf-peer-cursor__label', '.nf-node-peer-badge']) {
          await expect(page.locator(selector)).toHaveText(color);
          const result = await read(selector);
          assert.ok(
            result.contrast >= 4.5,
            `${selector} ${color}: ${result.contrast.toFixed(2)}`,
          );
          if (back) assert.deepEqual([result.back, result.text], [back, text], selector);
        }
      }
    },

    async 'the replay stops on its last step'() {
      const page = await open();
      await page.evaluate(() => {
        const { store } = window.demo.flow();
        for (const nodeId of ['a', 'b', 'c']) {
          store.recordExecutionEvent({
            kind: 'node-status',
            nodeId,
            status: 'success',
            latencyMs: 1000,
          });
        }
        store.seekExecutionStep(0);
      });
      const slider = page.getByRole('slider', { name: 'Execution step' });
      await expect(slider).toHaveAttribute('aria-valuetext', /^1 \/ 3, .*Alpha/);
      await page.getByRole('button', { name: 'Playback speed 1×' }).click();
      await page.getByRole('button', { name: 'Play replay' }).click();
      await expect(slider).toHaveAttribute('aria-valuetext', /^3 \/ 3/);
      await expect(
        page.getByRole('button', { name: 'Play replay' }),
      ).toBeVisible({ timeout: 40 });
      const next = page.getByRole('button', { name: 'Next step' });
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(next).toBeFocused();
    },

    async 'the panels do not cover each other in a narrow canvas'() {
      const page = await open();
      await page.evaluate(() => {
        const { store } = window.demo.flow();
        for (const nodeId of ['a', 'b']) {
          store.recordExecutionEvent({
            kind: 'node-status',
            nodeId,
            status: 'success',
            latencyMs: 1000,
            tokens: 1200,
            costUsd: 0.01,
          });
        }
      });
      for (const width of [1280, 860, 620, 390]) {
        await page.setViewportSize({ width, height: 700 });
        const boxes = {};
        for (const name of ['controls', 'minimap', 'execution-bar']) {
          const box = await page.locator(`.nf-${name}`).boundingBox();
          boxes[name] = box;
          assert.ok(
            box.x >= 0 && box.x + box.width <= width,
            `${name} inside ${width}px`,
          );
        }
        for (const [one, other] of [
          ['controls', 'minimap'],
          ['controls', 'execution-bar'],
          ['minimap', 'execution-bar'],
        ]) {
          const [a, b] = [boxes[one], boxes[other]];
          assert.ok(
            a.x + a.width <= b.x ||
              b.x + b.width <= a.x ||
              a.y + a.height <= b.y ||
              b.y + b.height <= a.y,
            `${one} and ${other} apart in ${width}px: ${JSON.stringify([a, b])}`,
          );
        }
      }
      const slider = page.getByRole('slider', { name: 'Execution step' });
      const bar = await page.locator('.nf-execution-bar').boundingBox();
      assert.ok((await slider.boundingBox()).width > bar.width * 0.8);
      await page.setViewportSize({ width: 1000, height: 700 });
    },

    async 'deleting a group deletes everything inside it'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.set([
          {
            id: 'leaf',
            parentId: 'inner',
            position: { x: 20, y: 60 },
            data: {},
          },
          {
            id: 'inner',
            type: 'group',
            parentId: 'outer',
            position: { x: 20, y: 40 },
            width: 300,
            height: 200,
            data: {},
          },
          {
            id: 'outer',
            type: 'group',
            selected: true,
            position: { x: 20, y: 20 },
            width: 400,
            height: 300,
            data: {},
          },
        ]),
      );
      await canvas(page).focus();
      await page.keyboard.press('Delete');
      assert.deepEqual(await nodes(page), []);
    },

    async 'the texts can be in Spanish'() {
      const page = await open('es');
      await expect(
        page.getByRole('application', { name: 'Lienzo interactivo del flujo' }),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Acercar' }),
      ).toBeVisible();
      await canvas(page).focus();
      await page.keyboard.press('Tab');
      await announced(page, 'Nodo Alpha seleccionado');
    },
  };

  const only = process.env['FLOW_TEST'];
  let failed = 0;
  let passed = 0;
  await Promise.all(
    // Four lanes share the browser.
    [0, 1, 2, 3].map(async (lane) => {
      const mine = Object.entries(tests)
        .filter(([name]) => !only || name.includes(only))
        .filter((_, index) => index % 4 === lane);
      for (const [name, test] of mine) {
        try {
          await test();
          passed++;
        } catch (error) {
          failed++;
          console.error(`✗ ${name}\n${error.stack}\n`);
        }
      }
    }),
  );
  await context.close();
  assert.equal(failed, 0, `${failed} flow browser tests failed`);
  assert.deepEqual(errors, []);
  console.log(`${passed} flow browser tests passed.`);
}
