import assert from 'node:assert/strict';
import { devices, expect } from '@playwright/test';

/** Application that the tests open. `flow-external-consumer-check.mjs` bundles it. */
export const FLOW_TEST_APP = `
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as F from '@neuralangular/angular-flow';
import { N_FLOW_LAYOUTS } from '@neuralangular/angular-flow/layouts';
import { N_FLOW_BPMN_SHAPES, N_FLOW_RECORD_TYPES, N_FLOW_RELATIONS } from '@neuralangular/angular-flow/notations';
import { NFlowExportComponent, exportFlowImage, printFlow } from '@neuralangular/angular-flow/export';

const options = new URLSearchParams(location.search);
const panels = options.has('bare')
  ? ''
  : '<n-flow-controls>' + (options.has('export') ? '<n-flow-export fileName="plan" [printOptions]="print" />' : '') + '</n-flow-controls><n-flow-minimap /><n-flow-payload-inspector />' +
    '<n-flow-execution-bar stepIntervalMs="150" />';
class Demo {
  flow = () => window.ng.getComponent(document.querySelector('n-flow'));
  nodes = signal([
    { id: 'a', type: 'input', position: { x: 40, y: 60 }, data: { label: 'Alpha' } },
    { id: 'b', position: { x: 340, y: 60 }, data: { label: 'Beta' } },
    { id: 'c', type: 'output', position: { x: 340, y: 260 }, data: { label: 'Gamma' } },
  ]);
  edges = signal([{ id: 'ab', source: 'a', target: 'b', label: 'yes', markerEnd: 'arrowclosed' }]);
  fit = options.has('fit');
  layouts = options.has('layouts') ? [
    ...N_FLOW_LAYOUTS,
    { id: 'slow', label: 'Slow', layout: () => new Promise((done) => (window.finish = done)) },
  ] : [];
  layers = signal(options.has('organize') ? [{ id: 'back', label: 'Back' }, { id: 'front', label: 'Front' }] : []);
  locked = signal(false);
  grid = signal(false);
  panOnScroll = signal(false);
  commands = signal([]);
  allowCycles = signal(true);
  approve = signal(undefined);
  canvas = options.has('canvas');
  onlyVisible = options.has('visible');
  print = { sheets: 4 };
  image = (options) => exportFlowImage(this.flow(), options);
  printNow = (options) => printFlow(this.flow(), options);
  types = N_FLOW_RECORD_TYPES;
  relations = N_FLOW_RELATIONS;
  shapes = [...(options.has('bpmn') ? N_FLOW_BPMN_SHAPES : []), { name: 'valve', label: 'Valve', category: 'Plant', path: 'M0 0L50 50L100 0V100L50 50L0 100Z' }];
  fields = options.has('fields') ? () => [
    { key: 'label', label: 'Title' },
    { key: 'days', label: 'Days', type: 'number' },
    { key: 'done', label: 'Done', type: 'switch' },
    { key: 'team', label: 'Team', type: 'choice', options: [{ value: 'a', label: 'Sales' }, { value: 'b', label: 'Legal' }] },
  ] : undefined;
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
    F.NFlowNodeResizerComponent, F.NFlowNodeToolbarComponent, F.NFlowHandleComponent, F.NFlowContextMenuComponent,
    F.NFlowPaletteComponent, F.NFlowPropertiesComponent,
    F.NFlowLayersComponent, F.NFlowSearchComponent, F.NFlowOutlineComponent, NFlowExportComponent,
  ],
  template: \`
    <button>Before</button>
    <n-flow #flow [fitViewOnInit]="fit" [layouts]="layouts" [nodeTypes]="types" [shapes]="shapes" [(nodes)]="nodes" [(edges)]="edges" [(layers)]="layers" [interactive]="!locked()" [snapToGrid]="grid()"
      [panOnScroll]="panOnScroll()" [canvasEdgeLayer]="canvas" [onlyRenderVisibleElements]="onlyVisible" [commands]="commands()"
      [allowCycles]="allowCycles()" [approveConnection]="approve()">
      <ng-template nFlowNodeTemplate="single" let-node="node">
        <n-flow-handle type="target" position="left" />
        <div style="padding:20px">Single</div>
        <n-flow-handle type="source" maxConnections="1" />
      </ng-template>
      <ng-template nFlowNodeTemplate="form" let-node="node">
        <div class="form" style="width:200px;height:100px;background:rgb(0,160,80)">
          <input type="radio" [name]="node.id" value="s" checked><input type="radio" [name]="node.id" value="l">
          <input class="text" value="old"><textarea>old</textarea>
          <i data-nf-noexport>Secret</i><b onclick="alert(1)" data-private="42">Kept</b><!-- note -->
        </div>
      </ng-template>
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
      <n-flow-context-menu />
      \${options.has('organize') ? '<n-flow-layers /><n-flow-outline position="bottom-left" /><n-flow-search />' : ''}
      \${options.has('shapes') ? '<n-flow-palette position="bottom-left" /><n-flow-properties [fields]="fields" />' : ''}
    </n-flow>
    \${options.has('outside') ? '<n-flow-palette [flow]="flow" [shapes]="false" [items]="items" />' : ''}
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

  /** Two tables with an edge, and an interface. */
  async function openTables() {
    const page = await open();
    await page.evaluate(() => {
      const record = (id, type, x, y, record, title = id) => ({
        id, type, position: { x, y }, data: { title }, record,
      });
      window.demo.edges.set([]);
      window.demo.nodes.set([
        record('one', 'entity', 40, 90, { fields: [{ id: 'id', name: 'id', type: 'uuid', key: 'primary' }, { id: 'name', name: 'name' }] }),
        record('two', 'entity', 360, 90, { fields: [{ id: 'id', name: 'id', type: 'uuid', key: 'primary' }, { id: 'one', name: 'one_id', type: 'uuid', key: 'foreign' }, { id: 'day', name: 'day' }] }),
        record('shape', 'class', 360, 330, { stereotype: 'interface', fields: [], methods: [{ id: 'area', name: 'area', parameters: '', visibility: 'public' }] }, 'Shape'),
      ]);
      window.demo.edges.set([
        { id: 'e', source: 'one', sourceHandle: 'id', target: 'two', targetHandle: 'one', ...window.demo.relations['one-to-many'] },
      ]);
    });
    await page.locator('[data-node-id="shape"]').waitFor();
    return page;
  }

  /** Writes in the field of a table that has just opened. */
  async function write(page, text) {
    await expect(page.locator('.nf-record input')).toBeFocused();
    await page.keyboard.type(text);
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

  const parentOf = async (page, id) =>
    (await nodes(page)).find((item) => item.id === id).parentId ?? null;
  /** Two nodes over a node with lanes. */
  const openLanes = async () => {
    const page = await open('bare');
    await page.evaluate(() => {
      window.demo.edges.set([]);
      window.demo.nodes.set([
        {
          id: 'pool', type: 'lanes', position: { x: 40, y: 150 }, width: 700, data: { title: 'Order' },
          lanes: { lanes: [{ id: 's', label: 'Sales', size: 120 }, { id: 't', label: 'Stock', size: 120 }] },
        },
        { id: 'a', position: { x: 40, y: 20 }, data: { label: 'Alpha' } },
        { id: 'b', position: { x: 340, y: 110 }, data: { label: 'Beta' } },
      ]);
    });
    await page.locator('.nf-lanes').waitFor();
    return page;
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
      // The handle covers the end of the line, so the arrow ends before it.
      const arrow = await pixel(to.x - 14, to.y + 3);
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

    async 'Escape puts back what is being dragged'() {
      const page = await open('bare');
      await page.evaluate(() =>
        window.demo.nodes.update((list) => [
          ...list,
          { id: 'box', type: 'box', position: { x: 600, y: 300 }, width: 200, height: 120, data: {} },
        ]),
      );
      const before = await nodes(page);
      const drag = async (from, selected) => {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await page.mouse.move(from.x + 40, from.y + 30, { steps: 3 });
        const changed = await nodes(page);
        const changedEdges = await edges(page);
        await page.keyboard.press('Escape');
        await announced(page, 'Drag cancelled');
        // The pointer is still down, and no longer moves anything.
        await page.mouse.move(from.x + 90, from.y + 90, { steps: 3 });
        await page.mouse.up();
        const after = await nodes(page);
        const size = ({ id, position, width, height }) => ({ id, position, width, height });
        assert.deepEqual(after.map(size), before.map(size));
        assert.equal(after.find((n) => n.selected)?.id, selected);
        assert.equal(
          await page.evaluate(() => window.demo.flow().store.canUndo()),
          false,
        );
        return { changed, changedEdges };
      };
      const moved = await drag(await center(node(page, 'b')), 'b');
      assert.notDeepEqual(moved.changed[1].position, before[1].position);

      await node(page, 'box').click({ position: { x: 20, y: 5 } });
      const sized = await drag(
        await center(node(page, 'box').locator('.nf-resizer__handle--se, [data-corner="se"]').first()),
        'box',
      );
      assert.notEqual(sized.changed[3].width, 200);

      // A waypoint
      await page.evaluate(() => {
        window.demo.edges.update((list) =>
          list.map((e) => ({ ...e, selected: true, waypoints: [{ x: 300, y: 200 }] })),
        );
        window.demo.nodes.update((list) => list.map((n) => ({ ...n, selected: false })));
      });
      const point = await drag(await center(page.locator('.nf-edge__waypoint')), undefined);
      assert.notDeepEqual(point.changedEdges[0].waypoints, [{ x: 300, y: 200 }]);
      assert.deepEqual((await edges(page))[0].waypoints, [{ x: 300, y: 200 }]);
    },

    async 'the parts of a line move with the pointer and the keyboard'() {
      const page = await open('bare');
      const edge = async () => (await edges(page))[0];
      const line = () => page.evaluate(() => window.demo.flow().store.resolvedEdges()[0].points);
      await page.evaluate(() => {
        window.demo.nodes.update((list) => list.map((n) => (n.id === 'b' ? { ...n, position: { x: 440, y: 300 } } : n)));
        window.demo.edges.update((list) => list.map((e) => ({ ...e, type: 'smoothstep', label: undefined })));
      });
      await page.locator('.nf-edge__hit').click();
      const bars = page.locator('.nf-edge__segment');
      await expect(bars).not.toHaveCount(0);
      const upright = page.locator('.nf-edge__segment:not(.nf-edge__segment--horizontal)');
      const x = (await line())[1].x;
      const from = await center(upright);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 30, from.y + 50, { steps: 4 });
      await page.mouse.up();
      assert.equal((await line())[1].x, x + 30);
      assert.equal((await edge()).waypoints.length, 1);
      await page.keyboard.press('Control+z');
      await expect.poll(async () => (await edge()).waypoints).toBe(undefined);

      // The keyboard: E goes to the edge and Tab to its parts.
      await canvas(page).focus();
      await page.evaluate(() => window.demo.flow().store.clearSelection());
      await page.keyboard.press('e');
      await page.keyboard.press('Tab');
      await announced(page, 'Horizontal line');
      await page.keyboard.press('Tab');
      await announced(page, 'Vertical line');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      assert.equal((await line())[1].x, x + 32);
      await page.keyboard.press('Delete');
      assert.equal((await edges(page)).length, 1, 'It deletes the point and not the edge');
      assert.equal((await edge()).waypoints, undefined);
      for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
      await expect(page.locator('.nf-edge__part--active')).toHaveCount(0);

      // A curve has a button that is also dragged, and a double click removes the point.
      await page.evaluate(() =>
        window.demo.edges.update((list) => list.map((e) => ({ ...e, type: 'bezier', selected: true }))),
      );
      const plus = await center(page.locator('.nf-edge__add-waypoint'));
      await page.mouse.move(plus.x, plus.y);
      await page.mouse.down();
      await page.mouse.move(plus.x + 60, plus.y - 40, { steps: 4 });
      await page.mouse.up();
      assert.equal((await edge()).waypoints.length, 1);
      const dot = await center(page.locator('.nf-edge__waypoint'));
      assert.ok(Math.abs(dot.x - plus.x - 60) < 2 && Math.abs(dot.y - plus.y + 40) < 2);
      await page.mouse.dblclick(dot.x, dot.y);
      assert.equal((await edge()).waypoints, undefined);
    },

    async 'the texts of an edge are written and moved in their place'() {
      const page = await open('bare');
      const edge = async () => (await edges(page))[0];
      const label = page.locator('.nf-edge-label').first();
      const field = page.locator('.nf-edge-label-input');
      await label.dblclick();
      await expect(field).toBeFocused();
      await field.fill('approved');
      await page.keyboard.press('Enter');
      await expect(field).toHaveCount(0);
      await expect(canvas(page)).toBeFocused();
      assert.equal((await edge()).label, 'approved');

      await page.keyboard.press('F2');
      await expect(field).toHaveValue('approved');
      await field.fill('nothing');
      await page.keyboard.press('Escape');
      await expect(field).toHaveCount(0);
      assert.equal((await edge()).label, 'approved');

      // A click out of the field saves it.
      await page.keyboard.press('F2');
      await field.fill('ok');
      await page.mouse.click(700, 500);
      await expect.poll(async () => (await edge()).label).toBe('ok');

      const from = await center(label);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 30, from.y, { steps: 4 });
      await page.mouse.up();
      const place = (await edge()).labelPosition;
      assert.ok(place > 0.55, String(place));

      // The same with the arrow keys, and the text at the end
      await page.evaluate(() =>
        window.demo.edges.update((list) => list.map((e) => ({ ...e, selected: true, endLabel: 'many' }))),
      );
      await canvas(page).focus();
      await page.keyboard.press('Tab');
      await announced(page, 'New waypoint');
      await page.keyboard.press('Tab');
      await announced(page, 'Text ok');
      await expect(label).toHaveClass(/nf-edge-label--active/);
      await page.keyboard.press('ArrowLeft');
      assert.ok((await edge()).labelPosition < place);
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await announced(page, 'Text many');
      await page.keyboard.press('Enter');
      await expect(field).toHaveValue('many');
      await page.keyboard.press('Escape');
    },

    async 'handles have a limit and the flow can refuse cycles'() {
      const page = await open('bare');
      await page.evaluate(() => {
        window.demo.edges.set([]);
        window.demo.nodes.update((list) => list.map((n) => (n.id === 'a' ? { ...n, type: 'single' } : n)));
        window.demo.allowCycles.set(false);
      });
      const port = (id, type) => node(page, id).locator(`.nf-handle--${type}`);
      const drag = async (from, to) => {
        const a = await center(from);
        const b = await center(to);
        await page.mouse.move(a.x, a.y);
        await page.mouse.down();
        await page.mouse.move(b.x, b.y, { steps: 4 });
        await page.mouse.up();
      };
      await drag(port('a', 'source'), port('b', 'target'));
      assert.equal((await edges(page)).length, 1);
      await expect(port('a', 'source')).toHaveClass(/nf-handle--full/);
      await drag(port('a', 'source'), port('c', 'target'));
      await announced(page, 'does not take more');
      await drag(port('b', 'source'), port('a', 'target'));
      await announced(page, 'cycle');
      assert.equal((await edges(page)).length, 1);
    },

    async 'a connection can wait for an answer'() {
      const page = await open('bare');
      await page.evaluate(() => {
        window.demo.approve.set(() => new Promise((done) => (window.answer = done)));
      });
      const connect = async () => {
        const a = await center(node(page, 'a').locator('.nf-handle--source'));
        const c = await center(node(page, 'c').locator('.nf-handle--target'));
        await page.mouse.move(a.x, a.y);
        await page.mouse.down();
        await page.mouse.move(c.x, c.y, { steps: 4 });
        await page.mouse.up();
      };
      const waiting = page.locator('.nf-connection-line__path--pending');
      await connect();
      await expect(waiting).toHaveCount(1);
      assert.equal((await edges(page)).length, 1);
      await page.evaluate(() => window.answer(false));
      await expect(waiting).toHaveCount(0);
      await announced(page, 'was not connected');
      assert.equal((await edges(page)).length, 1);
      await connect();
      await page.evaluate(() => window.answer(true));
      await expect.poll(async () => (await edges(page)).length).toBe(2);
    },

    async 'the context menu opens with the right button and runs commands'() {
      const page = await open('bare');
      const menu = page.getByRole('menu', { name: 'Actions', exact: true });
      const item = (name) => page.getByRole('menuitem', { name, exact: true });
      await node(page, 'b').click({ button: 'right' });
      await expect(menu).toBeVisible();
      await expect(item('Cut')).toBeVisible();
      await expect(item('Connect')).toBeFocused();
      await expect(item('Align')).toHaveCount(0);
      await expect(item('Undo')).toHaveCount(0);
      assert.equal((await nodes(page)).find((n) => n.selected).id, 'b');
      await expect(item('Duplicate')).toHaveAttribute('aria-keyshortcuts', 'Control+D');
      await item('Duplicate').click();
      await expect(menu).toHaveCount(0);
      await expect(canvas(page)).toBeFocused();
      assert.equal((await nodes(page)).length, 4);

      // The empty canvas has other commands, and pastes at the pointer.
      await node(page, 'a').click();
      await page.evaluate(() => window.demo.flow().store.copySelected());
      await page.mouse.click(700, 420, { button: 'right' });
      await expect(item('Cut')).toHaveCount(0);
      await item('Paste').click();
      await expect.poll(async () => (await nodes(page)).length).toBe(5);
      const box = await canvas(page).boundingBox();
      const last = (await nodes(page)).at(-1).position;
      assert.ok(Math.abs(last.x - (700 - box.x)) <= 1 && Math.abs(last.y - (420 - box.y)) <= 1);

      // An edge
      await page.evaluate(() => window.demo.edges.update((list) => list.map((e) => ({ ...e, waypoints: [{ x: 300, y: 200 }] }))));
      await page.locator('.nf-edge-label').click({ button: 'right' });
      await expect(item('Remove waypoints')).toBeVisible();
      await item('Delete').click();
      assert.equal((await edges(page)).length, 0);

      // A click out of it closes it. A menu next to a side stays in the window.
      await page.mouse.click(990, 590, { button: 'right' });
      await expect(menu).toBeVisible();
      const at = await menu.boundingBox();
      assert.ok(at.x + at.width <= 1000 && at.y + at.height <= 700);
      await page.mouse.click(600, 550);
      await expect(menu).toHaveCount(0);
    },

    async 'a long press opens the context menu, also without its event'() {
      for (const ios of [false, true]) {
        const phone = await browser.newContext({ viewport: { width: 1000, height: 700 }, hasTouch: true, isMobile: true });
        const page = await open('bare', phone);
        if (ios) {
          await page.evaluate(() =>
            addEventListener('contextmenu', (event) => event.stopImmediatePropagation(), true),
          );
        }
        const menu = page.getByRole('menu', { name: 'Actions', exact: true });
        const touch = await page.context().newCDPSession(page);
        const send = (type, touchPoints) =>
          touch.send('Input.dispatchTouchEvent', { type, touchPoints });
        const at = await center(node(page, 'b'));
        const before = await nodes(page);

        // A drag is not a long press.
        await send('touchStart', [at]);
        await send('touchMove', [{ x: at.x + 30, y: at.y }]);
        await page.waitForTimeout(900);
        await expect(menu).toHaveCount(0);
        await send('touchEnd', []);
        await page.evaluate(() => window.demo.flow().undo());

        await send('touchStart', [at]);
        await expect(menu).toBeVisible();
        await page.waitForTimeout(300);
        await send('touchEnd', []);
        await page.waitForTimeout(300);
        await expect(menu).toHaveCount(1);
        assert.deepEqual(
          (await nodes(page)).map((n) => n.position),
          before.map((n) => n.position),
        );
        await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).tap();
        assert.equal((await nodes(page)).length, 4);
        await phone.close();
      }
    },

    async 'the context menu works with the keyboard'() {
      const page = await open('bare');
      const item = (name) => page.getByRole('menuitem', { name, exact: true });
      await canvas(page).focus();
      await page.keyboard.press('Control+a');
      await page.evaluate(() => window.demo.edges.update((l) => l.map((e) => ({ ...e, selected: false }))));
      for (const key of ['Shift+F10', 'ContextMenu']) {
        await page.keyboard.press(key);
        await expect(page.getByRole('menu')).toHaveCount(1);
        await expect(item('Cut')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);
        await expect(canvas(page)).toBeFocused();
      }
      await page.keyboard.press('Shift+F10');
      await expect(item('Cut')).toBeFocused();
      await page.keyboard.press('a');
      await expect(item('Align')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(item('Left')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(item('Align')).toBeFocused();
      await expect(item('Left')).toHaveCount(0);
      await page.keyboard.press('Enter');
      await expect(item('Left')).toBeFocused();
      await page.keyboard.press('End');
      await expect(item('Distribute vertically')).toBeFocused();
      await page.keyboard.press('Home');
      await page.keyboard.press('Enter');
      assert.deepEqual((await nodes(page)).map((n) => n.position.x), [40, 40, 40]);
      await announced(page, 'Aligned 3 nodes to the left');
      await page.keyboard.press('Control+z');
      assert.deepEqual((await nodes(page)).map((n) => n.position.x), [40, 340, 340]);
    },

    async 'the application adds commands and changes the keys'() {
      const page = await open('bare');
      await page.evaluate(() => {
        window.ran = [];
        window.demo.commands.set([
          { id: 'duplicate', shortcut: 'Mod+J' },
          { id: 'select-all', remove: true },
          {
            id: 'approve',
            label: 'Approve',
            shortcut: 'P',
            menu: ['node'],
            section: 'review',
            enabled: (store, { node }) => node?.id === 'b',
            run: (store, { node }) => window.ran.push(node.id),
          },
        ]);
      });
      await node(page, 'a').click();
      await page.keyboard.press('p');
      await page.keyboard.press('Control+d');
      assert.equal((await nodes(page)).length, 3);
      await page.keyboard.press('Control+j');
      assert.equal((await nodes(page)).length, 4);
      await page.keyboard.press('Control+a');
      assert.equal((await nodes(page)).filter((n) => n.selected).length, 1);
      await node(page, 'b').click();
      await page.keyboard.press('p');
      await node(page, 'b').click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Approve' }).click();
      assert.deepEqual(await page.evaluate(() => window.ran), ['b', 'b']);
    },

    async 'the clipboard takes nodes to another page'() {
      const page = await open('bare');
      const other = await open('bare');
      await page.bringToFront();
      await node(page, 'a').click();
      await node(page, 'b').click({ modifiers: ['Shift'] });
      await page.keyboard.press('Control+c');
      await announced(page, 'Copied 2 nodes');
      await other.bringToFront();
      await canvas(other).focus();
      await other.keyboard.press('Control+v');
      await announced(other, 'Pasted 2 nodes');
      assert.equal((await nodes(other)).length, 5);
      assert.equal((await edges(other)).length, 2);
      // Firefox sends these events to the body.
      const prevented = await other.evaluate(() => {
        const clipboardData = new DataTransfer();
        const event = new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true });
        document.body.dispatchEvent(event);
        return event.defaultPrevented;
      });
      assert.equal(prevented, true);
      await other.keyboard.press('Control+x');
      assert.equal((await nodes(other)).length, 3);
      await other.keyboard.press('Control+v');
      assert.equal((await nodes(other)).length, 5);
    },

    async 'the area selects edges and the order shows at once'() {
      const page = await open('bare');
      const box = await canvas(page).boundingBox();
      await page.keyboard.down('Shift');
      await page.mouse.move(box.x + 10, box.y + 10);
      await page.mouse.down();
      await page.mouse.move(box.x + 640, box.y + 200, { steps: 4 });
      await page.mouse.up();
      await page.keyboard.up('Shift');
      assert.deepEqual((await edges(page)).map((e) => e.selected), [true]);

      await page.evaluate(() =>
        window.demo.nodes.update((list) => list.map((n) => ({ ...n, selected: false, position: { x: 100 + 20 * list.indexOf(n), y: 100 } }))),
      );
      const top = () =>
        page.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest('.nf-node').dataset.nodeId, { x: box.x + 200, y: box.y + 130 });
      await expect(node(page, 'c')).toHaveAttribute('style', /140px/);
      assert.equal(await top(), 'c');
      await node(page, 'c').click();
      await page.keyboard.press('Control+Shift+BracketLeft');
      await expect.poll(top).toBe('b');
      await page.keyboard.press('Control+BracketRight');
      await page.keyboard.press('Control+BracketRight');
      await expect.poll(top).toBe('c');
    },

    async 'a shape goes from the palette to the canvas'() {
      const page = await open('bare&shapes');
      const item = (id) => page.locator(`.nf-palette__item[data-item="${id}"]`);
      const drag = async (id) => {
        const from = await center(item(id));
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        // A fast pointer leaves the button at once.
        await page.mouse.move(500, 480);
        await expect(page.locator('.nf-palette-ghost')).toBeVisible();
      };
      await drag('diamond');
      const ghost = await center(page.locator('.nf-palette-ghost'));
      await page.mouse.up();
      await expect.poll(async () => (await nodes(page)).length).toBe(4);
      const added = (await nodes(page))[3];
      assert.deepEqual([added.type, added.appearance.shape, added.selected], ['shape', 'diamond', true]);
      const place = await center(node(page, added.id));
      assert.ok(Math.abs(place.x - ghost.x) < 2 && Math.abs(place.y - ghost.y) < 2);
      await expect(canvas(page)).toBeFocused();
      await page.keyboard.press('Control+z');
      assert.equal((await nodes(page)).length, 3);

      // Escape, or the place where it came from, leaves the graph as it was.
      await drag('cloud');
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await drag('cloud');
      const back = await center(page.locator('.nf-palette__head'));
      await page.mouse.move(back.x, back.y);
      await page.mouse.up();
      await expect(page.locator('.nf-palette-ghost')).toHaveCount(0);
      assert.equal((await nodes(page)).length, 3);
    },

    async 'the palette works with the keyboard'() {
      const page = await open('bare&shapes');
      const search = page.getByRole('textbox', { name: 'Search shapes' });
      await search.fill('plant');
      await expect(page.locator('.nf-palette__item')).toHaveText(['Valve']);
      await search.press('Escape');
      await expect(page.locator('.nf-palette__item')).toHaveCount(17);
      await search.press('ArrowDown');
      await expect(page.locator('[data-item="rectangle"]')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('End');
      await expect(page.locator('[data-item="valve"]')).toBeFocused();
      await page.keyboard.press('Enter');
      await announced(page, 'Added node Valve');
      assert.equal((await nodes(page))[3].appearance.shape, 'valve');
      await page.getByRole('button', { name: 'Shapes' }).click();
      await expect(page.locator('.nf-palette__item')).toHaveCount(0);
    },

    async 'people draw a shape on the canvas'() {
      const page = await open('bare&shapes');
      await page.getByRole('button', { name: 'Draw on the canvas' }).click();
      await page.locator('[data-item="circle"]').click();
      await page.mouse.move(400, 420);
      await page.mouse.down();
      await page.mouse.move(520, 480, { steps: 3 });
      await expect(page.locator('.nf-draw-layer path').first()).toBeVisible();
      await page.mouse.up();
      await expect.poll(async () => (await nodes(page)).length).toBe(4);
      const { width, height } = (await nodes(page))[3];
      assert.deepEqual([width, height], [120, 60]);
      await expect(page.locator('.nf-draw-layer')).toHaveCount(0);

      await page.locator('[data-item="circle"]').click();
      await page.keyboard.down('Shift');
      await page.mouse.move(400, 300);
      await page.mouse.down();
      await page.mouse.move(430, 390, { steps: 3 });
      await page.mouse.up();
      await page.keyboard.up('Shift');
      await expect.poll(async () => (await nodes(page)).length).toBe(5);
      const square = (await nodes(page))[4];
      assert.deepEqual([square.width, square.height], [90, 90]);

      await page.locator('[data-item="circle"]').click();
      await page.keyboard.press('Escape');
      await expect(page.locator('.nf-draw-layer')).toHaveCount(0);
      assert.equal((await nodes(page)).length, 5);
    },

    async 'the panel changes what is selected'() {
      const page = await open('bare&shapes&fields');
      const panel = page.getByRole('region', { name: 'Properties' });
      await expect(panel).toBeHidden();
      await page.getByRole('button', { name: 'Shapes' }).click();
      await node(page, 'a').click();
      await node(page, 'b').click({ modifiers: ['Shift'] });
      await expect(panel).toContainText('2 nodes');
      await expect(panel.getByLabel('Title')).toHaveAttribute('placeholder', 'Several values');
      await panel.getByLabel('Days').fill('7');
      await panel.getByLabel('Days').press('Shift+ArrowUp');
      // To leave a field does not change it again.
      await panel.getByLabel('Days').blur();
      await expect(panel.getByLabel('Days')).toHaveValue('17');
      await panel.getByRole('switch', { name: 'Done' }).click();
      await panel.getByRole('radio', { name: 'Sales' }).click();
      await panel.getByRole('radio', { name: 'Sales' }).press('ArrowRight');
      const data = (await nodes(page)).map((n) => n.data);
      assert.deepEqual(data.slice(0, 2).map((d) => [d.days, d.done, d.team]), [[17, true, 'b'], [17, true, 'b']]);
      assert.equal(data[2].days, undefined);
      // The keys of a field do not reach the graph.
      await panel.getByLabel('Title').press('Delete');
      assert.equal((await nodes(page)).length, 3);

      await page.locator('.nf-edge-label').click();
      await panel.getByLabel('Text of the connection', { exact: true }).fill('maybe');
      await panel.getByRole('radiogroup', { name: 'End of the line' }).getByRole('radio', { name: 'Circle', exact: true }).click();
      await panel.getByRole('radio', { name: 'Red' }).click();
      const [edge] = await edges(page);
      assert.deepEqual([edge.label, edge.markerEnd, edge.strokeColor], ['maybe', 'circle', '#ef4444']);
    },

    async 'the toolbar of a shape changes its look'() {
      const page = await open('bare&shapes');
      await page.evaluate(() =>
        window.demo.nodes.set([{ id: 's', type: 'shape', position: { x: 300, y: 250 }, width: 160, height: 90, data: { title: 'S' } }]),
      );
      await node(page, 's').click();
      const bar = page.getByRole('toolbar');
      await bar.getByRole('button', { name: 'Shape', exact: true }).click();
      await bar.getByRole('radio', { name: 'Valve' }).click();
      await page.keyboard.press('Escape');
      await expect(bar.getByRole('radio')).toHaveCount(0);
      await bar.getByRole('button', { name: 'Color' }).click();
      await bar.getByRole('textbox').fill('#123456');
      await expect.poll(async () => (await nodes(page))[0].appearance).toEqual({ shape: 'valve', color: '#123456' });
    },

    async 'a palette outside the canvas adds nodes'() {
      const page = await open('bare&outside');
      await page.setViewportSize({ width: 1000, height: 1100 });
      const from = await center(page.locator('[data-item="item3"]'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(200, 400);
      await page.mouse.up();
      await expect.poll(async () => (await nodes(page))[3]?.data).toEqual({ label: 'Item 3' });
    },

    async 'a finger takes a shape to the canvas'() {
      const phone = await browser.newContext({ ...devices['Pixel 7'] });
      try {
        const page = await open('bare&shapes', phone);
        const from = await center(page.locator('[data-item="rounded"]'));
        const cdp = await phone.newCDPSession(page);
        const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
        await touch('touchStart', [from]);
        for (let i = 1; i <= 6; i++) await touch('touchMove', [{ x: from.x + i * 35, y: from.y }]);
        await touch('touchEnd', []);
        await expect.poll(async () => (await nodes(page)).length).toBe(4);
      } finally {
        await phone.close();
      }
    },

    async 'a node goes into a lane and out of it'() {
      const page = await openLanes();
      const from = await center(node(page, 'a'));
      const to = await center(page.locator('.nf-lanes__area').nth(1));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 20, from.y + 10);
      await page.mouse.move(to.x, to.y, { steps: 4 });
      await expect(page.locator('.nf-lanes__area--drop')).toHaveCount(1);
      await page.mouse.up();
      assert.equal(await parentOf(page, 'a'), 'pool');
      await expect(page.locator('.nf-lanes__area--drop')).toHaveCount(0);
      // One step takes it back to where it was.
      await page.keyboard.press('Control+z');
      assert.deepEqual([await parentOf(page, 'a'), await position(page, 'a')], [null, { x: 40, y: 20 }]);
      await page.keyboard.press('Control+Shift+z');
      assert.equal(await parentOf(page, 'a'), 'pool');

      // Escape leaves it in its lane.
      const now = await center(node(page, 'a'));
      await page.mouse.move(now.x, now.y);
      await page.mouse.down();
      await page.mouse.move(now.x + 30, now.y - 330, { steps: 3 });
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.equal(await parentOf(page, 'a'), 'pool');
    },

    async 'the arrow keys take a node to another lane'() {
      const page = await openLanes();
      await node(page, 'b').click();
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
      assert.equal(await parentOf(page, 'b'), 'pool');
      await page.keyboard.press('Control+z');
      assert.deepEqual([await parentOf(page, 'b'), await position(page, 'b')], [null, { x: 340, y: 110 }]);
    },

    async 'people choose a layout in the controls'() {
      const page = await open('layouts');
      const button = page.getByRole('button', { name: 'Auto-layout workflow' });
      await button.focus();
      await page.keyboard.press('Enter');
      const menu = page.getByRole('menu', { name: 'Layout' });
      await expect(menu.getByRole('menuitem')).toHaveCount(8);
      await expect(menu.getByRole('menuitem', { name: 'By levels' })).toBeFocused();
      // The whole menu is in the window.
      const box = await menu.boundingBox();
      assert.ok(box.x >= 0 && box.y >= 0 && box.y + box.height <= 700, JSON.stringify(box));
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(button).toBeFocused();
      await expect(menu).toHaveCount(0);
      await announced(page, 'Arranged 3 nodes');
      // A tree goes down, so the line leaves from the bottom.
      const [a, b] = [await position(page, 'a'), await position(page, 'b')];
      assert.ok(b.y > a.y + 40, JSON.stringify([a, b]));
      assert.equal((await nodes(page)).find((n) => n.id === 'a').sourcePosition, 'bottom');
      await canvas(page).focus();
      await page.keyboard.press('Control+z');
      assert.deepEqual(await position(page, 'a'), { x: 40, y: 60 });

      await button.click();
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
      await expect(button).toBeFocused();
      await button.click();
      await page.mouse.click(700, 500);
      await expect(menu).toHaveCount(0);
    },

    async 'a layout that takes its time can be cancelled'() {
      const page = await open('layouts');
      const start = async () => {
        await page.getByRole('button', { name: 'Auto-layout workflow' }).click();
        await page.getByRole('menuitem', { name: 'Slow' }).click();
        await expect(cancel).toBeVisible();
      };
      const cancel = page.getByRole('button', { name: 'Cancel the layout' });
      await start();
      await expect(cancel).toBeFocused();
      await page.keyboard.press('Enter');
      await announced(page, 'Layout cancelled');
      await expect(cancel).toHaveCount(0);
      await start();
      await canvas(page).focus();
      await page.keyboard.press('Escape');
      await expect(cancel).toHaveCount(0);
      // Also when the focus is in another part of the page.
      await start();
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.press('Escape');
      await expect(cancel).toHaveCount(0);
      // A drag stops it too.
      await start();
      const at = await center(node(page, 'c'));
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x + 50, at.y, { steps: 3 });
      await page.mouse.up();
      await expect(cancel).toHaveCount(0);
      // The rest of the page works while it waits.
      await start();
      await node(page, 'b').click();
      await expect(cancel).toBeVisible();
      await page.evaluate(() => window.finish({ positions: new Map([['a', { x: 0, y: 0 }], ['b', { x: 0, y: 200 }]]) }));
      await expect(cancel).toHaveCount(0);
      assert.deepEqual(await position(page, 'b'), { x: 40, y: 240 });
    },

    async 'a layout arranges what is inside a group'() {
      const page = await open('bare&layouts');
      await page.evaluate(() => {
        window.demo.nodes.update((all) => [
          { id: 'g', type: 'group', position: { x: 20, y: 40 }, width: 700, height: 400, data: { label: 'Team' } },
          ...all.map((n) => ({ ...n, parentId: n.id === 'c' ? undefined : 'g' })),
        ]);
      });
      await node(page, 'g').click({ button: 'right', position: { x: 350, y: 300 } });
      await page.getByRole('menuitem', { name: 'Layout' }).click();
      await page.getByRole('menuitem', { name: 'Grid' }).click();
      const group = (await nodes(page)).find((n) => n.id === 'g');
      assert.ok(group.width < 500 && group.height < 250, JSON.stringify(group));
      assert.deepEqual([await position(page, 'c'), group.position], [{ x: 340, y: 260 }, { x: 20, y: 40 }]);
      // The line goes between the nearest sides, and not between the handles.
      await page.evaluate(() => window.demo.nodes.update((all) => all.map((n) => n.id === 'b' ? { ...n, position: { x: 24, y: 300 } } : n)));
      const points = () => page.evaluate(() => {
        const { sourceX, sourceY, targetX, targetY } = window.demo.flow().store.resolvedEdges()[0];
        return [sourceX, sourceY, targetX, targetY].map(Math.round);
      });
      await expect.poll(async () => (await points())[3]).toBe(340);
      const [fromX, fromY, toX, toY] = await points();
      assert.ok(Math.abs(fromX - toX) < 40 && fromY < toY && toY === 340, JSON.stringify([fromX, fromY, toX, toY]));
    },

    async 'the first fit follows the size until the view moves'() {
      const page = await open('bare&fit');
      const resize = async (height) => {
        await canvas(page).evaluate((element, h) => (element.style.height = h + 'px'), height);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 50))));
      };
      const middle = async () => {
        const boxes = await page.locator('.nf-node').evaluateAll((all) =>
          all.map((one) => one.getBoundingClientRect().toJSON()),
        );
        const top = Math.min(...boxes.map((one) => one.top));
        const bottom = Math.max(...boxes.map((one) => one.bottom));
        const box = await canvas(page).boundingBox();
        return (top + bottom) / 2 - box.y - box.height / 2;
      };
      for (const height of [460, 900]) {
        await resize(height);
        assert.ok(Math.abs(await middle()) < 5, `${await middle()} px from the middle`);
      }
      await page.evaluate(() => window.demo.flow().store.setViewport({ x: 7, y: 7, zoom: 1 }));
      await resize(500);
      assert.deepEqual(await viewport(page), { x: 7, y: 7, zoom: 1 });
    },

    async 'the keyboard changes the lanes'() {
      const page = await openLanes();
      const lanes = async () => (await nodes(page)).find((n) => n.id === 'pool').lanes;
      await page.getByRole('button', { name: 'Lane Sales' }).focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('F2');
      await expect(page.getByRole('textbox', { name: 'Name of the lane' })).toBeFocused();
      await page.keyboard.type('Shop');
      await page.keyboard.press('Enter');
      const shop = page.getByRole('button', { name: 'Lane Shop' });
      await expect(shop).toBeFocused();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(shop).toBeFocused();
      await announced(page, 'Moved Shop to 2 of 2');
      assert.deepEqual((await lanes()).lanes.map((l) => l.label), ['Stock', 'Shop']);
      // To undo moves the lane back, and the keys still get to it.
      await page.keyboard.press('Control+z');
      await page.waitForFunction(() => document.querySelector('[data-lane]').textContent.includes('Shop'));
      await expect(shop).toBeFocused();
      await page.keyboard.press('Control+Shift+z');
      await page.waitForFunction(() => document.querySelector('[data-lane]').textContent.includes('Stock'));
      await expect(shop).toBeFocused();

      const size = page.getByRole('separator', { name: 'Size of Shop' });
      await size.focus();
      await page.keyboard.press('ArrowDown');
      assert.equal((await lanes()).lanes[1].size, 136);
      await expect(size).toHaveAttribute('aria-valuenow', '136');

      const bar = page.getByRole('toolbar');
      await bar.getByRole('button', { name: 'Add a lane after this one' }).click();
      await expect(page.getByRole('button', { name: 'Lane Lane 3' })).toBeFocused();
      // The key takes the lane away, and not the node.
      await page.keyboard.press('Delete');
      await expect(shop).toBeFocused();
      assert.deepEqual((await lanes()).lanes.map((l) => l.label), ['Stock', 'Shop']);
      await bar.getByRole('button', { name: 'Lane color' }).click();
      await bar.getByRole('radio', { name: 'Green' }).click();
      assert.equal((await lanes()).lanes[1].color, '#22a06b');
    },

    async 'a pointer changes the size of a lane'() {
      const page = await openLanes();
      await page.locator('.nf-lanes__bar').click();
      const from = await center(page.getByRole('separator', { name: 'Size of Sales' }));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x, from.y + 40, { steps: 3 });
      await page.mouse.up();
      const sizes = async () => (await nodes(page)).find((n) => n.id === 'pool').lanes.lanes.map((l) => l.size);
      assert.deepEqual(await sizes(), [160, 120]);
      await page.keyboard.press('Control+z');
      assert.deepEqual(await sizes(), [120, 120]);
      // The empty part of a lane is canvas.
      const empty = await center(page.locator('.nf-lanes__area').first());
      await page.mouse.click(empty.x, empty.y);
      assert.ok(!(await nodes(page)).some((n) => n.selected));
    },

    async 'a locked canvas does not change the lanes'() {
      const page = await openLanes();
      await page.evaluate(() => window.demo.locked.set(true));
      await page.getByRole('button', { name: 'Lane Sales' }).click();
      await page.keyboard.press('Delete');
      await page.keyboard.press('F2');
      await expect(page.getByRole('toolbar')).toHaveCount(0);
      await expect(page.getByRole('separator')).toHaveCount(0);
      assert.equal((await nodes(page)).find((n) => n.id === 'pool').lanes.lanes.length, 2);
    },

    async 'people hide, lock and order the layers'() {
      const page = await open('bare&organize');
      const panel = page.getByRole('region', { name: 'Layers' });
      await node(page, 'b').click();
      await panel.getByRole('button', { name: /^Front/ }).click();
      await panel.getByRole('button', { name: 'Move the selection to this layer' }).click();
      assert.equal((await nodes(page))[1].layer, 'front');

      await panel.getByRole('button', { name: 'Lock Front' }).click();
      await node(page, 'b').click();
      assert.ok(!(await nodes(page))[1].selected);
      const from = await center(node(page, 'b'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 80, from.y + 50, { steps: 3 });
      await page.mouse.up();
      assert.deepEqual(await position(page, 'b'), { x: 340, y: 60 });

      await panel.getByRole('button', { name: 'Show Front' }).click();
      await expect(node(page, 'b')).toHaveCount(0);
      await expect(page.locator('.nf-edge')).toHaveCount(0);
      await panel.getByRole('button', { name: 'Show Front' }).click();
      await expect(node(page, 'b')).toBeVisible();

      await panel.getByRole('button', { name: /^Front/ }).focus();
      await page.keyboard.press('Alt+ArrowDown');
      assert.deepEqual(await page.evaluate(() => window.demo.layers().map((l) => l.id)), ['front', 'back']);
      await panel.getByRole('button', { name: 'Add a layer' }).click();
      await expect(panel.getByRole('textbox')).toBeFocused();
      await page.keyboard.type('Notes');
      await page.keyboard.press('Enter');
      await expect(panel.getByRole('button', { name: /^Notes/ })).toBeFocused();
      assert.equal(await page.evaluate(() => window.demo.layers()[2].label), 'Notes');
    },

    async 'the menu moves a node to a layer'() {
      const page = await open('bare&organize');
      await node(page, 'a').click({ button: 'right' });
      await page.getByRole('menuitem', { name: 'Layer' }).click();
      await page.getByRole('menuitem', { name: 'Back', exact: true }).click();
      assert.equal((await nodes(page))[0].layer, 'back');
    },

    async 'the search goes through what it finds'() {
      const page = await open('bare&organize');
      await page.evaluate(() =>
        window.demo.nodes.update((list) => list.map((n) => (n.id === 'c' ? { ...n, position: { x: 2600, y: 1800 } } : n))),
      );
      await canvas(page).focus();
      await page.keyboard.press('Control+f');
      const search = page.getByRole('search');
      const field = search.getByRole('textbox');
      await expect(field).toBeFocused();
      await page.keyboard.type('ga');
      await expect(search.getByRole('status')).toHaveText('Gamma, 1 of 1');
      await expect(node(page, 'c')).toBeInViewport({ ratio: 1 });
      await field.fill('a');
      // It stays on the same one.
      await expect(search.getByRole('status')).toHaveText('Gamma, 3 of 3');
      await page.keyboard.press('Enter');
      await expect(search.getByRole('status')).toHaveText('Alpha, 1 of 3');
      await expect(node(page, 'a')).toHaveClass(/nf-node--match-current/);
      await field.fill('zzz');
      await expect(search.getByRole('status')).toHaveText('No results');
      await page.keyboard.press('Escape');
      await expect(search).toBeHidden();
      await expect(canvas(page)).toBeFocused();
      await expect(page.locator('.nf-node--match')).toHaveCount(0);
    },

    async 'without the search, the browser keeps its keys'() {
      const page = await open('bare');
      await canvas(page).focus();
      const prevented = await canvas(page).evaluate(
        (host) => !host.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', ctrlKey: true, cancelable: true })),
      );
      assert.equal(prevented, false);
    },

    async 'the outline reads the diagram and goes to a node'() {
      const page = await open('bare&organize');
      const tree = page.getByRole('tree');
      const active = async () =>
        tree.evaluate((host) => document.getElementById(host.getAttribute('aria-activedescendant')).getAttribute('aria-label'));
      await expect(tree.getByRole('treeitem')).toHaveCount(3);
      await tree.focus();
      assert.equal(await active(), 'Alpha');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expect.poll(active).toBe('Connection to Beta, yes');
      await page.keyboard.press(' ');
      assert.ok((await edges(page))[0].selected);
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expect(tree.getByRole('treeitem')).toHaveCount(3);
      await page.keyboard.type('g');
      await expect.poll(active).toBe('Gamma');
      await page.keyboard.press('Enter');
      await expect(canvas(page)).toBeFocused();
      assert.ok((await nodes(page))[2].selected);
    },

    async 'the outline of a big diagram only has the rows in sight'() {
      const page = await open('bare&organize');
      await page.evaluate(() =>
        window.demo.nodes.set(Array.from({ length: 800 }, (_, i) => ({ id: 'n' + i, position: { x: 0, y: i * 100 }, data: { label: 'Step ' + i } }))),
      );
      const tree = page.getByRole('tree');
      await tree.focus();
      await page.keyboard.press('End');
      const last = tree.getByRole('treeitem', { name: 'Step 799' });
      await expect(last).toBeInViewport();
      await expect(last).toHaveAttribute('aria-posinset', '800');
      assert.ok((await tree.getByRole('treeitem').count()) < 70);
    },

    async 'an image has the nodes as they are'() {
      const page = await open('export&visible');
      const result = await page.evaluate(async () => {
        const { demo } = window;
        demo.nodes.set([
          { id: 'here', type: 'form', position: { x: 0, y: 0 }, data: {}, selected: true },
          { id: 'far', type: 'form', position: { x: 6000, y: 0 }, data: {} },
        ]);
        demo.edges.set([{ id: 'e', source: 'here', target: 'far', selected: true }]);
        await new Promise((done) => setTimeout(done, 200));
        const find = (name) => document.querySelector('.nf-node .form ' + name);
        find('[value=l]').checked = true;
        find('.text').value = 'new <text>';
        find('textarea').value = 'new & more';
        const drawn = document.querySelectorAll('.nf-node').length;
        const svg = await demo.image({ format: 'svg', padding: 10, title: 'A & B' });
        const text = await svg.blob.text();
        const xml = new DOMParser().parseFromString(text, 'image/svg+xml');
        const colorsOf = async ({ blob }) => {
          const bitmap = await createImageBitmap(blob);
          const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
          const context = canvas.getContext('2d');
          context.drawImage(bitmap, 0, 0);
          const at = (x, y) => [...context.getImageData(x, y, 1, 1).data];
          return [bitmap.width, bitmap.height, at(4, 4), at(30, 190), at(bitmap.width - 30, 190)];
        };
        const png = await demo.image({ padding: 10, background: 'transparent' });
        const one = await demo.image({ padding: 10, nodeIds: ['far'], format: 'jpeg', background: '#ff0000' });
        const huge = await demo.image({ scale: 1000 });
        return {
          drawn,
          after: document.querySelectorAll('.nf-node').length,
          left: document.querySelectorAll('.nf-export').length,
          chosen: find('[value=l]').checked,
          selected: demo.nodes()[0].selected && demo.edges()[0].selected,
          undo: demo.flow().store.canUndo(),
          error: xml.querySelector('parsererror')?.textContent,
          title: xml.querySelector('title').textContent,
          forms: [...xml.querySelectorAll('foreignObject textarea')].map((area) => area.textContent),
          values: [...xml.querySelectorAll('foreignObject input[type=radio]')].map((input) => input.hasAttribute('checked')),
          field: xml.querySelector('foreignObject input:not([type])').getAttribute('value'),
          text,
          size: [svg.width, svg.height],
          missing: svg.missing,
          png: [png.blob.type, ...(await colorsOf(png))],
          one: [one.blob.type, ...(await colorsOf(one))],
          huge: [huge.width <= 16384 && huge.width > 16000, huge.scale < 3],
        };
      });
      assert.equal(result.drawn, 1, 'Only one node is in view');
      assert.equal(result.after, 1);
      assert.equal(result.left, 0);
      assert.deepEqual([result.chosen, result.selected, result.undo], [true, true, false]);
      assert.equal(result.error, undefined);
      assert.equal(result.title, 'A & B');
      assert.deepEqual(result.forms, ['new & more', 'old']);
      assert.deepEqual(result.values, [false, true, true, false]);
      assert.equal(result.field, 'new <text>');
      assert.ok(result.text.includes('Kept'));
      for (const hidden of ['Secret', 'onclick', 'data-private', 'note', 'nf-node', '_ng', 'var(--']) {
        const html = result.text.slice(result.text.indexOf('<foreignObject'), result.text.indexOf('</foreignObject>'));
        assert.ok(!html.includes(hidden), hidden);
      }
      assert.ok(result.size[0] >= 6220 && result.size[0] < 6260, String(result.size));
      assert.deepEqual(result.missing, []);
      const [type, width, , corner, first, last] = result.png;
      assert.equal(type, 'image/png');
      assert.ok(Math.abs(width - result.size[0] * 2) <= 1);
      assert.equal(corner[3], 0);
      assert.deepEqual([first, last], [[0, 160, 80, 255], [0, 160, 80, 255]]);
      const [jpeg, small, , red] = result.one;
      assert.equal(jpeg, 'image/jpeg');
      assert.ok(small < 500, String(small));
      assert.ok(red[0] > 250 && red[1] < 5);
      assert.deepEqual(result.huge, [true, true]);
      await page.close();
    },
    async 'the menu saves files and says it'() {
      const page = await open('export');
      const button = page.getByRole('button', { name: 'Save or print' });
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem').first()).toBeFocused();
      const [png] = await Promise.all([
        page.waitForEvent('download'),
        page.keyboard.press('Enter'),
      ]);
      assert.equal(png.suggestedFilename(), 'plan.png');
      await announced(page, 'plan.png');
      await expect(button).toBeFocused();
      await expect(button).not.toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menuitem').first()).toBeFocused();
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
      const [json] = await Promise.all([
        page.waitForEvent('download'),
        page.keyboard.press('Enter'),
      ]);
      assert.equal(json.suggestedFilename(), 'plan.json');
      await expect(page.getByRole('menu')).toHaveCount(0);
      await page.close();
    },
    async 'an image that fails says it in the menu'() {
      const page = await open('export');
      await page.evaluate(() => {
        HTMLCanvasElement.prototype.toBlob = () => {
          throw new Error('no memory');
        };
      });
      await page.getByRole('button', { name: 'Save or print' }).click();
      await page.getByRole('menuitem').first().click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expect(page.locator('.nf-export')).toHaveCount(0);
      await page.close();
    },
    async 'the keyboard prints on several sheets'() {
      const page = await open('export');
      await page.evaluate(() => {
        window.demo.nodes.update((nodes) => [
          ...nodes,
          { id: 'z', position: { x: 2600, y: 1500 }, data: { label: 'Zeta' } },
        ]);
        new MutationObserver((records) => {
          for (const frame of records.flatMap((record) => [...record.addedNodes])) {
            if (frame.tagName !== 'IFRAME') continue;
            frame.contentWindow.print = () => {
              const { document } = frame.contentWindow;
              window.printed = {
                title: document.title,
                labels: [...document.querySelectorAll('.label')].map((label) => label.textContent),
                sheets: document.querySelectorAll('.sheet').length,
                ready: [...document.images].every((image) => image.naturalWidth > 0),
                css: document.querySelector('style').textContent,
              };
              frame.contentWindow.dispatchEvent(new Event('afterprint'));
            };
          }
        }).observe(document.body, { childList: true });
      });
      await canvas(page).focus();
      await page.keyboard.press('Control+p');
      const dialog = page.getByRole('dialog', { name: 'Print the flow' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('status')).toContainText('4 sheets');
      const fewer = dialog.getByRole('button', { name: 'Fewer sheets' });
      await fewer.click();
      await fewer.click();
      await expect(dialog.getByRole('status')).toContainText('2 sheets');
      await dialog.getByRole('radio', { name: 'A3' }).focus();
      // The keys of the window do not move the nodes or close the canvas.
      await page.keyboard.press('ArrowRight');
      await expect(dialog.getByRole('radio', { name: 'Letter' })).toBeChecked();
      await page.keyboard.press('Delete');
      assert.equal((await nodes(page)).length, 4);
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toHaveCount(0);
      await expect(canvas(page)).toBeFocused();
      await page.keyboard.press('Control+p');
      await dialog.getByRole('button', { name: 'Print', exact: true }).click();
      await page.waitForFunction(() => window.printed);
      const printed = await page.evaluate(() => window.printed);
      assert.equal(printed.sheets, 4);
      assert.equal(printed.ready, true);
      assert.equal(printed.title, 'plan');
      assert.match(printed.labels[1], /plan.*2.*4/);
      assert.match(printed.css, /@page \{ size: (8\.27|11\.69)/);
      await expect(page.locator('iframe')).toHaveCount(0);
      await page.close();
    },
    async 'the browser keeps its print key without the button'() {
      const page = await open();
      const prevented = await page.evaluate(() => {
        const event = new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, bubbles: true, cancelable: true });
        document.querySelector('n-flow').dispatchEvent(event);
        return event.defaultPrevented;
      });
      assert.equal(prevented, false);
      await page.close();
    },
    async 'a saved flow opens in one step to undo'() {
      const page = await open();
      const saved = await page.evaluate(() => JSON.stringify(window.demo.flow().toObject()));
      const wrong = await page.evaluate(() =>
        window.demo.flow().load({ nodes: [{ id: 'n' }], edges: [] }),
      );
      assert.equal(wrong.flow, null);
      assert.equal((await nodes(page)).length, 3);
      await page.evaluate(() =>
        window.demo.flow().load({ nodes: [{ id: 'n', position: { x: 0, y: 0 }, data: { label: 'New' } }], edges: [] }),
      );
      await expect(page.locator('.nf-node')).toHaveCount(1);
      await announced(page, '1 node');
      await page.evaluate(() => window.demo.flow().undo());
      await expect(page.locator('.nf-node')).toHaveCount(3);
      await page.evaluate((text) => window.demo.flow().load(text), saved);
      assert.equal((await edges(page)).length, 1);
      await page.close();
    },
    async 'the fields of a table change with the keyboard'() {
      const page = await openTables();
      const names = async () =>
        (await nodes(page))[1].record.fields.map((field) => field.name);
      await node(page, 'two').getByText('two', { exact: true }).click();
      const row = (name) => node(page, 'two').getByRole('option', { name });
      await expect(row('one_id')).toHaveAttribute('tabindex', '-1');
      await row('one_id').focus();
      await page.keyboard.press('Alt+ArrowUp');
      await expect.poll(names).toEqual(['one_id', 'id', 'day']);
      await expect(row('one_id')).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(row('id: uuid, Primary key')).toBeFocused();
      await page.keyboard.press('F2');
      await write(page, 'code: int');
      await page.keyboard.press('Enter');
      await expect(row('code: int, Primary key')).toBeFocused();
      await page.keyboard.press('F2');
      await write(page, 'nothing');
      await page.keyboard.press('Escape');
      await expect(row('code: int, Primary key')).toBeFocused();
      await expect.poll(names).toEqual(['one_id', 'code', 'day']);
      // Takes away the field and its edge, and not the table.
      await page.keyboard.press('ArrowUp');
      await expect(row('one_id')).toBeFocused();
      await page.keyboard.press('Delete');
      await expect.poll(names).toEqual(['code', 'day']);
      await expect.poll(async () => (await edges(page)).length).toBe(0);
      await announced(page, 'Deleted one_id');
      await page.keyboard.press('Control+z');
      await expect.poll(async () => (await edges(page)).length).toBe(1);
      await expect.poll(async () => (await names()).length).toBe(3);
      await page.close();
    },
    async 'the toolbar of a table changes its fields'() {
      const page = await openTables();
      const field = async (i) => (await nodes(page))[1].record.fields[i];
      const two = node(page, 'two');
      // The first press is for the table.
      await two.getByText('day').click();
      await expect(two.getByRole('option', { selected: true })).toHaveCount(0);
      await two.getByRole('button', { name: 'Add a field' }).click();
      await write(page, 'total: int');
      await page.keyboard.press('Enter');
      await expect.poll(async () => (await field(3))?.name).toBe('total');
      await two.getByText('day').click();
      const foreign = two.getByRole('button', { name: 'Foreign key' });
      await foreign.click();
      await two.getByRole('button', { name: 'Primary key' }).click();
      await expect.poll(async () => (await field(2))?.key).toBe('both');
      await foreign.click();
      await expect.poll(async () => (await field(2))?.key).toBe('primary');
      await two.getByRole('button', { name: 'Can be empty' }).click();
      await expect.poll(async () => (await field(2))?.optional).toBe(true);
      await two.getByText('day').dblclick();
      await expect(two.getByRole('textbox', { name: 'Name and type' })).toBeFocused();
      await write(page, 'date');
      await canvas(page).click({ position: { x: 20, y: 560 } });
      await expect.poll(async () => (await field(2))?.name).toBe('date');
      await two.getByText('two', { exact: true }).click();
      await two.getByRole('button', { name: 'Rename' }).click();
      await write(page, 'Second');
      await page.keyboard.press('Enter');
      await expect.poll(async () => (await nodes(page))[1].data.title).toBe('Second');
      await page.close();
    },
    async 'people connect the fields of two tables'() {
      const page = await openTables();
      const handle = (id, field, type) =>
        node(page, id).locator(`[data-handle-id="${field}"][data-handle-type="${type}"]`);
      const from = await center(handle('one', 'name', 'source'));
      const to = await center(handle('two', 'day', 'target'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x - 30, to.y, { steps: 3 });
      await page.mouse.move(to.x, to.y, { steps: 3 });
      await page.mouse.up();
      await expect.poll(async () => (await edges(page)).length).toBe(2);
      const made = (await edges(page)).at(-1);
      assert.deepEqual([made.sourceHandle, made.targetHandle], ['name', 'day']);
      // With the keyboard it starts from the field with the focus.
      await node(page, 'one').getByText('one', { exact: true }).click();
      const name = node(page, 'one').getByRole('option', { name: 'name' });
      await expect(name).toHaveAttribute('tabindex', '-1');
      await name.focus();
      await page.keyboard.press('c');
      await announced(page, 'one (name)');
      await page.keyboard.press('Enter');
      await expect.poll(async () => (await edges(page)).length).toBe(3);
      assert.equal((await edges(page)).at(-1).sourceHandle, 'name');
      // A drag from a row moves the table.
      const before = await position(page, 'two');
      const box = await center(node(page, 'two').getByText('day'));
      await page.mouse.move(box.x, box.y);
      await page.mouse.down();
      await page.mouse.move(box.x + 40, box.y + 30, { steps: 4 });
      await page.mouse.up();
      assert.notDeepEqual(await position(page, 'two'), before);
      await page.close();
    },
    async 'a class has its kind, its members and a lock'() {
      const page = await openTables();
      const shape = node(page, 'shape');
      await expect(shape.getByText('«interface»')).toBeVisible();
      await shape.getByText('Shape').click();
      await shape.getByRole('button', { name: 'Rename' }).click();
      await expect(shape.getByRole('textbox')).toHaveValue('«interface» Shape');
      await write(page, '<<enum>> Kind');
      await page.keyboard.press('Enter');
      await expect(shape.getByText('«enum»')).toBeVisible();
      const kind = (await nodes(page))[2];
      assert.deepEqual([kind.data.title, kind.record.stereotype], ['Kind', 'enum']);
      await shape.getByRole('button', { name: 'Add a method' }).click();
      await write(page, '+ of(a: int): Kind');
      await page.keyboard.press('Enter');
      await expect(shape.getByRole('option', { name: 'of(a: int)' })).toBeVisible();
      const method = (await nodes(page))[2].record.methods.at(-1);
      assert.deepEqual([method.name, method.parameters, method.type, method.visibility], ['of', 'a: int', 'Kind', 'public']);
      await page.evaluate(() => window.demo.locked.set(true));
      await expect(shape.getByRole('option')).toHaveCount(0);
      await expect(shape.getByRole('listitem')).toHaveCount(2);
      await expect(shape.getByRole('button')).toHaveCount(0);
      await page.close();
    },
    async 'the image of a table is without its selection'() {
      const page = await openTables();
      const image = () =>
        page.evaluate(async () => (await window.demo.image({ format: 'svg' })).blob.text());
      const before = await image();
      await node(page, 'two').getByText('two', { exact: true }).click();
      await expect(page.locator('.nf-record--selected')).toHaveCount(1);
      await canvas(page).focus();
      await page.mouse.move(5, 5);
      await expect.poll(image).toBe(before);
      await page.close();
    },
    async 'the symbols of BPMN are in the palette'() {
      const page = await open('shapes&bpmn');
      await page.locator('.nf-palette input').fill('gateway');
      const item = page.getByRole('button', { name: 'Parallel gateway' });
      await item.click();
      const added = (await nodes(page)).at(-1);
      assert.deepEqual([added.appearance.shape, added.width], ['bpmn-parallel', 56]);
      const box = await node(page, added.id).boundingBox();
      const text = await node(page, added.id).getByText('Parallel gateway').boundingBox();
      assert.ok(text.y + text.height <= box.y, 'Its name is above');
      assert.equal(await node(page, added.id).locator('.nf-handle').count(), 4);
      await page.close();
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
