import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const sbDist = path.resolve('dist/storybook/@neural/angular-ui');
const darkOutDir = path.resolve('apps/site/public/screenshots/components');
const lightOutDir = path.resolve('apps/site/public/screenshots/components-light');

if (!fs.existsSync(sbDist)) {
  console.error(
    'Built Storybook not found at dist/storybook/@neural/angular-ui.\nRun: pnpm build:storybook',
  );
  process.exit(1);
}

const themeArg = process.argv.find((a) => a.startsWith('--theme='));
const requestedTheme = themeArg ? themeArg.slice('--theme='.length).trim() : 'both';
const themesToCapture =
  requestedTheme === 'dark'
    ? ['dark']
    : requestedTheme === 'light'
      ? ['light']
      : ['dark', 'light'];

if (themesToCapture.includes('dark')) fs.mkdirSync(darkOutDir, { recursive: true });
if (themesToCapture.includes('light')) fs.mkdirSync(lightOutDir, { recursive: true });

const targets = [
  { slug: 'button', id: 'components-button--gradient-filled', width: 760, height: 420 },
  { slug: 'login-button', id: 'components-login-button--providers', width: 720, height: 420 },
  { slug: 'split-button', id: 'components-split-button--variants', width: 720, height: 420 },
  { slug: 'speed-dial', id: 'actions-menus-speeddial--semi-circle-up', width: 640, height: 400 },
  { slug: 'autocomplete', id: 'forms-autocomplete--basic', width: 700, height: 380 },
  { slug: 'cascade-select', id: 'forms-cascadeselect--preview-open', width: 780, height: 460 },
  { slug: 'checkbox', id: 'forms-checkbox--basic', width: 560, height: 340 },
  { slug: 'datepicker', id: 'forms-datepicker--date-range', width: 800, height: 560 },
  { slug: 'float-label', id: 'forms-floatlabel--basic', width: 660, height: 380 },
  { slug: 'icon-field', id: 'forms-iconfield--basic', width: 660, height: 380 },
  { slug: 'ifta-label', id: 'forms-iftalabel--states', width: 680, height: 440 },
  { slug: 'input-color', id: 'forms-inputcolor--swatch-and-hex', width: 560, height: 420 },
  { slug: 'input-group', id: 'forms-inputgroup--basic', width: 720, height: 380 },
  { slug: 'input-mask', id: 'forms-inputmask--basic', width: 680, height: 440 },
  { slug: 'input-number', id: 'forms-input-number--bounded', width: 600, height: 360 },
  { slug: 'input-otp', id: 'forms-input-otp--prefilled', width: 640, height: 360 },
  { slug: 'input-password', id: 'forms-password--strengths', width: 760, height: 500 },
  { slug: 'input-tags', id: 'forms-inputtags--basic', width: 700, height: 380 },
  { slug: 'input', id: 'forms-input--text-inputs', width: 820, height: 460 },
  { slug: 'key-filter', id: 'forms-keyfilter--basic', width: 680, height: 460 },
  { slug: 'knob', id: 'forms-knob--telemetry-dials', width: 680, height: 360 },
  { slug: 'label', id: 'forms-label--variants', width: 560, height: 360 },
  { slug: 'listbox', id: 'forms-listbox--single-and-multiple', width: 760, height: 440 },
  { slug: 'radio-group', id: 'forms-radiogroup--basic', width: 560, height: 340 },
  { slug: 'rating', id: 'forms-rating--playground', width: 600, height: 340 },
  { slug: 'select', id: 'forms-select--model-select', width: 680, height: 420 },
  { slug: 'select-button', id: 'forms-select-button--multiple', width: 680, height: 340 },
  { slug: 'slider', id: 'forms-slider--colors', width: 680, height: 420 },
  { slug: 'textarea', id: 'forms-textarea--with-helpers', width: 700, height: 420 },
  { slug: 'toggle-button', id: 'forms-toggle-button--states', width: 640, height: 340 },
  { slug: 'switch', id: 'forms-switch--states', width: 560, height: 340 },
  { slug: 'tree-select', id: 'forms-treeselect--preview-open', width: 860, height: 600 },
  { slug: 'card', id: 'components-card--variants', width: 840, height: 480 },
  { slug: 'accordion', id: 'components-accordion--default', width: 760, height: 440 },
  { slug: 'divider', id: 'panel-divider--types-and-alignment', width: 760, height: 420 },
  { slug: 'fieldset', id: 'panel-fieldset--basic', width: 760, height: 440 },
  { slug: 'panel', id: 'panel-panel--basic', width: 760, height: 440 },
  { slug: 'scroll-area', id: 'panel-scroll-area--basic', width: 760, height: 440 },
  { slug: 'splitter', id: 'panel-splitter--nested', width: 800, height: 440 },
  { slug: 'stepper', id: 'actions-menus-stepper--design-system', width: 800, height: 440 },
  { slug: 'tabs', id: 'panel-tabs--basic', width: 760, height: 400 },
  { slug: 'toolbar', id: 'panel-toolbar--basic', width: 820, height: 360 },
  { slug: 'breadcrumb', id: 'actions-menus-breadcrumb--design-system', width: 760, height: 360 },
  { slug: 'command-menu', id: 'components-command-palette--basic', width: 760, height: 480 },
  { slug: 'context-menu', id: 'menu-context-menu--preview-open', width: 760, height: 440 },
  { slug: 'dock', id: 'menu-dock--basic', width: 760, height: 360 },
  { slug: 'mega-menu', id: 'menu-mega-menu--basic', width: 820, height: 420 },
  { slug: 'menu', id: 'menu-menu--basic', width: 700, height: 440 },
  { slug: 'menubar', id: 'menu-menubar--basic', width: 820, height: 420 },
  { slug: 'navbar', id: 'menu-navbar--basic', width: 980, height: 300 },
  { slug: 'sidebar', id: 'menu-sidebar--basic', width: 820, height: 460 },
  { slug: 'app-bar', id: 'menu-app-bar--basic', width: 640, height: 240 },
  { slug: 'bottom-nav', id: 'menu-bottom-nav--basic', width: 640, height: 400 },
  { slug: 'tiered-menu', id: 'menu-tiered-menu--basic', width: 820, height: 420 },
  { slug: 'confirm-dialog', id: 'overlay-confirm-dialog--preview-open', width: 760, height: 440 },
  { slug: 'confirm-popup', id: 'overlay-confirm-popup--preview-open', width: 760, height: 440 },
  { slug: 'dialog', id: 'overlay-dialog--preview-open', width: 780, height: 460 },
  { slug: 'drawer', id: 'overlay-drawer--preview-open', width: 800, height: 480 },
  { slug: 'bottom-sheet', id: 'overlay-bottom-sheet--preview-open', width: 800, height: 480 },
  { slug: 'dynamic-dialog', id: 'overlay-dynamic-dialog--preview-open', width: 780, height: 460 },
  { slug: 'popover', id: 'overlay-popover--preview-open', width: 760, height: 440 },
  { slug: 'tooltip', id: 'overlay-tooltip--preview-open', width: 760, height: 420 },
  { slug: 'message', id: 'messages-message--severities', width: 780, height: 460 },
  { slug: 'toast', id: 'messages-toast--preview-open', width: 760, height: 440 },
  { slug: 'badge', id: 'components-badge--variants', width: 700, height: 400 },
  { slug: 'chip', id: 'components-chip--filter-chips', width: 740, height: 420 },
  { slug: 'alert', id: 'components-alert--severities', width: 800, height: 480 },
  { slug: 'progress', id: 'components-progress--variants', width: 760, height: 440 },
  { slug: 'animate-on-scroll', id: 'misc-animate-on-scroll--basic', width: 760, height: 440 },
  { slug: 'auto-focus', id: 'misc-autofocus--basic', width: 720, height: 400 },
  { slug: 'avatar', id: 'components-avatar--sizes-and-variants', width: 740, height: 420 },
  { slug: 'bind', id: 'misc-bind--basic', width: 720, height: 400 },
  { slug: 'block-ui', id: 'misc-blockui--basic', width: 760, height: 440 },
  { slug: 'class-names', id: 'misc-classnames--basic', width: 760, height: 420 },
  { slug: 'fluid', id: 'misc-fluid--basic', width: 760, height: 440 },
  { slug: 'focus-trap', id: 'misc-focus-trap--basic', width: 760, height: 440 },
  { slug: 'inplace', id: 'misc-inplace--basic', width: 720, height: 400 },
  { slug: 'meter-group', id: 'misc-metergroup--horizontal', width: 760, height: 420 },
  { slug: 'progress-spinner', id: 'components-spinner--variants', width: 740, height: 400 },
  { slug: 'ripple', id: 'misc-ripple--basic', width: 760, height: 400 },
  { slug: 'scroll-top', id: 'misc-scrolltop--parent-container', width: 740, height: 420 },
  { slug: 'skeleton', id: 'components-skeleton--composite-layout', width: 780, height: 440 },
  { slug: 'style-class', id: 'misc-styleclass--toggle-and-animate', width: 760, height: 420 },
  { slug: 'tag', id: 'misc-tag--severities', width: 740, height: 380 },
  { slug: 'terminal', id: 'misc-terminal--interactive', width: 780, height: 440 },
  { slug: 'ai-pipeline', id: 'app-patterns-ai-pipeline--default', width: 760, height: 480 },
  { slug: 'image-compare', id: 'app-patterns-image-compare--default', width: 780, height: 480 },
  { slug: 'data-view', id: 'components-dataview--grid-view', width: 800, height: 440 },
  { slug: 'order-list', id: 'data-orderlist--basic', width: 700, height: 460 },
  { slug: 'org-chart', id: 'data-display-orgchart--design-system', width: 820, height: 460 },
  { slug: 'paginator', id: 'data-paginator--full-featured', width: 800, height: 300 },
  { slug: 'pick-list', id: 'data-display-picklist--design-system', width: 760, height: 420 },
  { slug: 'table', id: 'components-table--basic', width: 840, height: 480 },
  { slug: 'timeline', id: 'app-patterns-timeline--activity-feed', width: 760, height: 460 },
  { slug: 'tree', id: 'data-display-tree--design-system', width: 720, height: 420 },
  { slug: 'tree-table', id: 'data-treetable--basic', width: 820, height: 460 },
  { slug: 'virtual-scroller', id: 'data-virtualscroller--ten-thousand-rows', width: 780, height: 440 },
  { slug: 'carousel', id: 'media-carousel--basic', width: 840, height: 360 },
  { slug: 'gallery', id: 'media-gallery--basic', width: 760, height: 480 },
  { slug: 'file-upload', id: 'file-fileupload--advanced', width: 760, height: 480 },
  { slug: 'filter-service', id: 'utilities-filterservice--interactive', width: 740, height: 380 },
];

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(sbDist, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();

const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const onlySet = onlyArg
  ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;
const selectedTargets = onlySet ? targets.filter((t) => onlySet.has(t.slug)) : targets;

for (const theme of themesToCapture) {
  const outDir = theme === 'light' ? lightOutDir : darkOutDir;
  const context = await browser.newContext({
    deviceScaleFactor: 2,
    colorScheme: theme,
  });
  const page = await context.newPage();

  for (const item of selectedTargets) {
    await page.setViewportSize({ width: item.width, height: item.height });
    const url = `${baseUrl}/iframe.html?id=${encodeURIComponent(item.id)}&viewMode=story&globals=theme:${theme}`;
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.locator('#storybook-root > *').first().waitFor({ timeout: 15000 });
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-n-theme', t);
      document.documentElement.classList.toggle('n-theme-dark', t === 'dark');
      document.documentElement.classList.toggle('n-theme-light', t === 'light');
      return document.fonts?.ready;
    }, theme);
    await page.waitForTimeout(450);

    const outFile = path.join(outDir, `${item.slug}.png`);
    await page.screenshot({ path: outFile, type: 'png' });
    console.log(`Captured [${theme}] ${item.slug}.png (${item.width}x${item.height} @2x)`);
  }

  await context.close();
}

await browser.close();
server.close();
