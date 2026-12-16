import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';

const require = createRequire(import.meta.url);
const { buildSync } = createRequire(
  require.resolve('@angular/build/package.json'),
)('esbuild');
const dir = mkdtempSync(join(tmpdir(), 'neural-flow-'));
const pkg = '@neuralangular/angular-flow';
function npm(args) {
  const windows = process.platform === 'win32';
  const cli = join(
    dirname(process.execPath),
    'node_modules/npm/bin/npm-cli.js',
  );
  return execFileSync(
    windows ? process.execPath : 'npm',
    windows ? [cli, ...args] : args,
    {
      cwd: dir,
      encoding: 'utf8',
      timeout: 45000,
    },
  );
}

let browser;
try {
  writeFileSync(join(dir, 'package.json'), '{"private":true}');
  const [pack] = JSON.parse(
    npm(['pack', resolve('packages/flow'), '--json', '--ignore-scripts']),
  );
  npm([
    'install',
    '--offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--legacy-peer-deps',
    './' + pack.filename,
  ]);
  const external = createRequire(join(dir, 'package.json'));
  assert.ok(external.resolve(pkg).startsWith(dir));
  assert.ok(external.resolve(pkg + '/core').startsWith(dir));
  assert.match(
    readFileSync(external.resolve(pkg + '/ai/manifest.json'), 'utf8'),
    /NFlowShapeNodeComponent/,
  );
  const css = readFileSync(external.resolve(pkg + '/styles'), 'utf8');
  // The consumer supplies Angular peers. Resolve Flow only from the installed archive.
  const result = buildSync({
    absWorkingDir: dir,
    bundle: true,
    write: false,
    metafile: true,
    nodePaths: [resolve('node_modules')],
    stdin: {
      resolveDir: dir,
      contents: `
      import '@angular/compiler';
      import {Component} from '@angular/core';
      import {bootstrapApplication} from '@angular/platform-browser';
      import {NFlowComponent, NFlowMiniMapComponent} from '@neuralangular/angular-flow';
      import {exportFlowToSvg} from '@neuralangular/angular-flow/core';
      class Demo {
        nodes = [{id:'a', type:'shape', selected:true, position:{x:100,y:100}, width:260,height:200,
          shapePorts:[{id:'yes',type:'source'},{id:'no',type:'source'}],
          data:{title:'Review', media:{kind:'avatar',src:'bad.png',alt:'Reviewer',fallback:'AL'}}},
          {id:'b',type:'shape',position:{x:520,y:60},data:{title:'Publish'}},
          {id:'c',type:'shape',position:{x:520,y:330},data:{title:'Return'}}];
        edges = ['yes','no'].map((id,i)=>({id,source:'a',sourceHandle:id,target:i?'c':'b',targetHandle:'in'}));
        save(snapshot){localStorage.setItem('flow', JSON.stringify(snapshot))}
        constructor(){
          const saved = localStorage.getItem('flow');
          if(saved) Object.assign(this, JSON.parse(saved));
          window.demo=this;window.exportSvg=()=>exportFlowToSvg(this.nodes,this.edges)}
      }
      Component({selector:'test-app',standalone:true,imports:[NFlowComponent,NFlowMiniMapComponent],
        template:'<n-flow #flow [(nodes)]="nodes" [(edges)]="edges"><n-flow-minimap /></n-flow><button (click)="flow.undo()">Undo</button><button (click)="flow.redo()">Redo</button><button (click)="save(flow.toObject())">Save</button>'})(Demo);
      bootstrapApplication(Demo);
    `,
    },
  });
  assert.ok(
    Object.keys(result.metafile.inputs).some((p) =>
      p.startsWith('node_modules/' + pkg + '/dist/'),
    ),
  );
  browser = await chromium.launch({ timeout: 15000 });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 500));
  });
  page.setDefaultTimeout(5000);
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'document'
      ? route.fulfill({
          contentType: 'text/html',
          body:
            '<style>' +
            css +
            ' n-flow.nf-flow{height:600px}</style><test-app></test-app>',
        })
      : route.fulfill({ body: 'invalid image', contentType: 'image/png' }),
  );
  await page.goto('http://consumer.test/');
  await page.addScriptTag({ content: result.outputFiles[0].text });
  const node = page.locator('.nf-node[data-node-id="a"]');
  await expect(node.getByRole('img', { name: 'Reviewer' })).toHaveText('AL');
  for (const shape of ['circle', 'hexagon', 'rectangle', 'diamond']) {
    await node.getByRole('button', { name: shape, exact: true }).click();
    await expect(node.locator('n-flow-shape-node')).toHaveAttribute(
      'data-shape',
      shape,
    );
    const path = await node
      .locator('n-flow-shape-node > svg path')
      .getAttribute('d');
    await expect(page.locator('.nf-minimap path').first()).toHaveAttribute(
      'd',
      path,
    );
    assert.ok(
      (await page.evaluate(() => window.exportSvg())).includes(
        'd="' + path + '"',
      ),
    );
  }
  await node.locator('input[type=color]').evaluate((el) => {
    el.value = '#cc5533';
    el.dispatchEvent(new Event('change'));
  });
  await expect(page.locator('.nf-minimap path').first()).toHaveAttribute(
    'fill',
    '#cc5533',
  );
  await page.getByText('Undo', { exact: true }).click();
  await expect(page.locator('.nf-minimap path').first()).not.toHaveAttribute(
    'fill',
    '#cc5533',
  );
  await page.getByText('Redo', { exact: true }).click();
  await expect(page.locator('.nf-minimap path').first()).toHaveAttribute(
    'fill',
    '#cc5533',
  );
  const ports = await node
    .locator('n-flow-handle')
    .evaluateAll((els) => els.map((el) => [el.offsetLeft, el.offsetTop]));
  assert.deepEqual(ports, [
    [217, 67],
    [217, 133],
  ]);
  assert.match(
    await page.evaluate(() => window.exportSvg()),
    /stroke="#cc5533"/,
  );
  assert.deepEqual(
    await page.evaluate(() => window.demo.edges.map((e) => e.sourceHandle)),
    ['yes', 'no'],
  );
  const corner = await node.locator('.nf-resizer__handle--se').boundingBox();
  const x = corner.x + corner.width / 2;
  const y = corner.y + corner.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 40, { steps: 4 });
  await page.mouse.up();
  await expect(node).toHaveCSS('width', '300px');
  await page.getByText('Undo', { exact: true }).click();
  await expect(node).toHaveCSS('width', '260px');
  await page.getByText('Redo', { exact: true }).click();
  await expect(node).toHaveCSS('width', '300px');
  await page.getByText('Save', { exact: true }).click();
  await page.reload();
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await expect(node).toHaveCSS('width', '300px');
  await expect(node.locator('n-flow-shape-node')).toHaveAttribute(
    'data-shape',
    'diamond',
  );
  await expect(node.locator('[data-handle-id="yes"]')).toHaveCSS(
    'left',
    '250px',
  );
  await expect(node.locator('[data-handle-id="no"]')).toHaveCSS('top', '160px');
  assert.deepEqual(
    await page.evaluate(() => window.demo.edges.map((e) => e.sourceHandle)),
    ['yes', 'no'],
  );
  assert.equal(
    await page.evaluate(() => window.demo.nodes[0].data.title),
    'Review',
  );
  assert.deepEqual(errors, []);
  console.log(
    pack.filename,
    'passed in Chromium from an isolated npm install.',
  );
} finally {
  await browser?.close();
  rmSync(dir, { recursive: true, force: true });
}
