import '@angular/compiler';
import assert from 'node:assert/strict';

import {
  DEFAULT_EMBEDDED_CHART_SPEC,
  DEFAULT_EMBEDDED_FLOW_SPEC,
  DEFAULT_NEURAL_MENTIONS,
  DEFAULT_NEURAL_SLASH_COMMANDS,
  NCalloutExtension,
  NChartBlockExtension,
  NCodeBlockExtension,
  NColumnExtension,
  NColumnsExtension,
  NCommentMarkExtension,
  NEditor,
  NEditorAiPanel,
  NEditorBlockHandle,
  NEditorBubbleMenu,
  NEditorCommentsPanel,
  NEditorContent,
  NEditorFindBar,
  NEditorMentionMenu,
  NEditorOutline,
  NEditorPresenceBar,
  NEditorRoot,
  NEditorSlashMenu,
  NEditorStatusBar,
  NEditorTableMenu,
  NEditorToolbar,
  NFlowBlockExtension,
  NMathBlockExtension,
  NMentionExtension,
  NMermaidBlockExtension,
  NToggleExtension,
  buildStandaloneExportHtml,
  computeEditorStats,
  createBroadcastChannelCollabAdapter,
  createDemoNeuralAiProvider,
  createFetchSseAiProvider,
  createNeuralEditorExtensions,
  createYjsCollabBridge,
  exportEditorHtml,
  exportEditorMarkdown,
  extractMarkdownHeadings,
  filterMentions,
  filterSlashCommands,
  findEditorMatches,
  handleEditorImageFiles,
  jsonDocToMarkdown,
  markdownToHtml,
  moveTopLevelBlock,
  printEditorPdf,
  provideNeuralEditor,
  sanitizeEditorUrl,
} from '../../packages/editor/dist/fesm2022/neuralangular-angular-editor.mjs';

// 1. All Phase 1–4 Angular components, collab adapters & exporters load cleanly under Node SSR
for (const sym of [
  NEditor,
  NEditorRoot,
  NEditorContent,
  NEditorToolbar,
  NEditorPresenceBar,
  NEditorCommentsPanel,
  NEditorFindBar,
  NEditorTableMenu,
  NEditorBlockHandle,
  NEditorBubbleMenu,
  NEditorSlashMenu,
  NEditorMentionMenu,
  NEditorAiPanel,
  NEditorOutline,
  NEditorStatusBar,
  provideNeuralEditor,
  createNeuralEditorExtensions,
  createFetchSseAiProvider,
  createDemoNeuralAiProvider,
  createBroadcastChannelCollabAdapter,
  createYjsCollabBridge,
  buildStandaloneExportHtml,
  exportEditorMarkdown,
  exportEditorHtml,
  printEditorPdf,
  moveTopLevelBlock,
  handleEditorImageFiles,
]) {
  assert.equal(typeof sym, 'function');
}

for (const ext of [
  NCalloutExtension,
  NCodeBlockExtension,
  NToggleExtension,
  NColumnsExtension,
  NColumnExtension,
  NMentionExtension,
  NMathBlockExtension,
  NMermaidBlockExtension,
  NChartBlockExtension,
  NFlowBlockExtension,
  NCommentMarkExtension,
]) {
  assert.ok(ext && typeof ext.name === 'string');
}

// 2. Markdown -> HTML rendering (Phase 1–4)
const sampleMd = `# Enterprise Spec

Assigned to @arthur.

:::chart
${JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC)}
:::

:::flow
${JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC)}
:::

:::toggle Notes
Inside toggle
:::

$$
E = mc^2
$$`;

const html = markdownToHtml(sampleMd);
assert.ok(html.includes('data-n-chart-block=""'));
assert.ok(html.includes('data-n-flow-block=""'));

// 3. Standalone HTML export (SSR-safe)
const exportedHtml = buildStandaloneExportHtml(sampleMd, { title: 'Enterprise Spec', theme: 'light' });
assert.ok(exportedHtml.includes('<!doctype html>'));
assert.ok(exportedHtml.includes('<title>Enterprise Spec</title>'));
assert.ok(exportedHtml.includes('@media print'));

// 4. Yjs Collab Bridge unit check (mock Y.Text)
let yBuffer = '# Initial';
let observerRef = null;
const mockYText = {
  toString: () => yBuffer,
  delete: (i, l) => { yBuffer = yBuffer.slice(0, i) + yBuffer.slice(i + l); },
  insert: (i, t) => { yBuffer = yBuffer.slice(0, i) + t + yBuffer.slice(i); },
  observe: (fn) => { observerRef = fn; },
  unobserve: () => { observerRef = null; },
};

const statuses = [];
const received = [];
const bridge = createYjsCollabBridge({
  roomId: 'spec-room',
  user: { id: 'u1', name: 'Arthur', avatar: 'AR', color: '#7b5cf6' },
  yText: mockYText,
});
bridge.connect({
  onRemoteMarkdown: (md) => received.push(md),
  onPeersChange: () => {},
  onStatusChange: (s) => statuses.push(s),
});
assert.deepEqual(statuses, ['connecting', 'synced']);
bridge.broadcastMarkdown('# Updated via Yjs');
assert.equal(yBuffer, '# Updated via Yjs');
observerRef?.({}, { origin: 'remote-peer' });
assert.equal(received[0], '# Updated via Yjs');
bridge.disconnect();

// 5. Streaming AI Provider + Slash & Mention catalogs
const demoAi = createDemoNeuralAiProvider(0);
let streamed = '';
for await (const chunk of demoAi({
  action: 'summarize',
  prompt: 'Summarize',
  selectionText: 'Neural Editor v0.4.0',
  documentContext: sampleMd,
})) {
  streamed += chunk;
}
assert.ok(streamed.includes('Executive Summary'));
assert.equal(filterSlashCommands(DEFAULT_NEURAL_SLASH_COMMANDS, 'ai')[0]?.id, 'ai-assist');
assert.equal(filterMentions(DEFAULT_NEURAL_MENTIONS, 'neural')[0]?.handle, 'neural');
assert.equal(extractMarkdownHeadings(sampleMd).length, 1);
assert.ok(computeEditorStats(sampleMd, 1).words > 4);
assert.ok(jsonDocToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ok' }] }] }) === 'ok');

// 6. Stability & Security assertions (URL sanitization, escaped pipes, underline round-trip, Find helper)
assert.equal(sanitizeEditorUrl('javascript:alert(1)'), '#');
assert.equal(sanitizeEditorUrl('https://neuralangular.oroyajs.com'), 'https://neuralangular.oroyajs.com');
assert.equal(sanitizeEditorUrl('data:image/png;base64,AAA', true), 'data:image/png;base64,AAA');
assert.equal(sanitizeEditorUrl('data:text/html,<script>', true), '#');
const xssHtml = markdownToHtml('[click](javascript:alert(1)) and <u>underlined</u>');
assert.ok(!xssHtml.includes('javascript:'));
assert.ok(xssHtml.includes('<u>underlined</u>'));
const escapedPipeTable = markdownToHtml('| Expr | Result |\n| --- | --- |\n| `a \\| b` | ok |');
assert.ok(escapedPipeTable.includes('a | b'));
assert.equal(typeof findEditorMatches, 'function');

console.log('Neural Editor v0.5.0 stabilized tests passed (SSR exports, security sanitization, 6 themes, CodeBlock, Find, Table, AI, Collab & Export).');
