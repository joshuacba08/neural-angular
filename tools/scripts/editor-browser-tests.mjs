import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

/** Application that the tests open. `editor-browser-check.mjs` bundles it. */
export const EDITOR_TEST_APP = `
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import * as E from '@neuralangular/angular-editor';
import { NEditorFormsDirective } from '@neuralangular/angular-editor/forms';

const options = new URLSearchParams(location.search);
window.E = E;
class Demo {
  md = signal(options.get('md') ?? 'Hello world');
  comments = signal(JSON.parse(options.get('comments') ?? '[]'));
  readOnly = signal(options.has('readonly'));
  source = signal(false);
  adapter = signal(undefined);
  upload = signal(undefined);
  uploadError;
  control = new FormControl('From the form', { nonNullable: true });
  commands = [];
  editor;
  html;
  root = () => window.ng.getComponent(document.querySelector('n-editor-root'));
  constructor() { window.demo = this; }
}
const FORM = '<n-editor [formControl]="control" (editorReady)="editor = $event" />';
const FULL = \`
    <n-editor [(markdown)]="md" [(comments)]="comments" [(sourceMode)]="source" [readOnly]="readOnly()"
      [collabAdapter]="adapter()" [slashCommands]="commands" [showToolbar]="\${options.has('toolbar')}"
      showPresenceBar (editorReady)="editor = $event" (htmlChange)="html = $event"
      [uploadImage]="upload()" (imageUploadError)="uploadError = $event" ariaLabel="Release notes" />\`;
Component({
  selector: 'test-app',
  imports: [E.NEditor, ReactiveFormsModule, NEditorFormsDirective],
  template: \`
    <button>Before</button>
    \${options.has('form') ? FORM : FULL}
    <button>After</button>\`,
})(Demo);
bootstrapApplication(Demo, { providers: [
  ...(options.has('es') ? [E.provideNEditorMessages(E.N_EDITOR_MESSAGES_ES)] : []),
  ...(options.has('global') ? [E.provideNeuralEditor({
    mode: 'classic', showOutline: false, placeholder: 'Global placeholder',
    aiProvider: async function* () { yield 'From the global provider'; },
  })] : []),
] });
`;

/** Flow that does not fit in a phone. */
const WIDE_FLOW = JSON.stringify({
  nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id })),
  edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd' }],
});

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** Puts the focus in the document and selects a range. */
async function select(page, range) {
  await page.locator('.ProseMirror').focus();
  await page.evaluate((value) => demo.editor.commands.setTextSelection(value), range);
}

const ACCENTS = ['#7b5cf6', '#6741d9', '#f59e0b', '#fb7185', '#7f7f7f', '#fff', '#000', 'oklch(0.7 0.15 180)'];

/** Color of the text of an element, and its contrast with the background. */
function readContrast(locator) {
  return locator.evaluate((element) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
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
    return { text: text.join(), contrast: light / dark };
  });
}

const TESTS = {
  async 'Markdown with odd syntax opens and is not changed'(open) {
    const md = '***bold italic*** text\n\n```c++\nint a;\n```\n\n- a\n  - b\n\n3. c\n4. d\n\n:::note';
    const page = await open({ md });
    await expect(page.locator('.ProseMirror strong em, .ProseMirror em strong')).toHaveText('bold italic');
    await expect(page.locator('.ProseMirror li li')).toHaveText('b');
    await expect(page.locator('.n-ed-codeblock-lang')).toHaveValue('c++');
    assert.equal(await page.evaluate(() => demo.md()), md);
    assert.equal(await page.evaluate(() => E.jsonDocToMarkdown(demo.editor.getJSON())), md);
  },

  async 'The HTML of the document can be loaded again'(open) {
    const page = await open({ md: ':::toggle Title\nBody\n:::' });
    const again = await page.evaluate(() => {
      demo.editor.commands.setContent(demo.editor.getHTML());
      return E.jsonDocToMarkdown(demo.editor.getJSON());
    });
    assert.equal(again, ':::toggle Title\nBody\n:::');
  },

  async 'Find keeps the focus, marks the matches and replaces them'(open) {
    const page = await open({ md: 'one **o**ne\n\nOne\n\nnone' });
    await select(page, 1);
    await page.keyboard.press('ControlOrMeta+Shift+H');
    const find = page.getByRole('textbox', { name: 'Find in document…' });
    await expect(find).toBeFocused();
    await page.keyboard.type('one');
    await expect(find).toHaveValue('one');
    await expect(page.locator('.n-ed-find-count')).toHaveText('1 of 4');
    await expect(page.locator('.n-ed-match--active').first()).toBeVisible();
    await page.keyboard.press('Shift+Enter');
    await expect(page.locator('.n-ed-find-count')).toHaveText('4 of 4');
    await page.getByRole('button', { name: 'Whole word' }).click();
    await expect(page.locator('.n-ed-find-count')).toHaveText('3 of 3');
    await page.getByRole('button', { name: 'Match case' }).click();
    await expect(page.locator('.n-ed-find-count')).toHaveText('2 of 2');
    await page.getByRole('textbox', { name: 'Replace with…' }).fill('two one');
    await page.getByRole('button', { name: 'Replace all' }).click();
    assert.equal(await page.evaluate(() => demo.editor.getText()), 'two one two one\n\nOne\n\nnone');
    await page.keyboard.press('Escape');
    await expect(page.locator('.ProseMirror')).toBeFocused();
    await expect(page.locator('.n-ed-match')).toHaveCount(0);
  },

  async 'A read-only document cannot change'(open) {
    const md = ':::toggle Title\nBody\n:::\n\n```ts\nlet a;\n```\n\n$$\nx\n$$';
    const page = await open({ md, readonly: '', toolbar: '' });
    await expect(page.locator('.ProseMirror')).toHaveAttribute('aria-readonly', 'true');
    await expect(page.locator('.n-ed-edit-only').first()).toBeHidden();
    await expect(page.locator('.n-ed-codeblock-lang')).toBeDisabled();
    await page.getByRole('button', { name: 'Bullet list' }).click({ force: true });
    await page.locator('.n-ed-toggle-input').click();
    await page.keyboard.type('zzz');
    await page.locator('.n-ed-math-preview').click();
    await expect(page.locator('.n-ed-math .n-ed-rich-edit')).toBeHidden();
    // Readers can still close a section.
    await page.locator('.n-ed-toggle-btn').click();
    await expect(page.locator('.n-ed-toggle-body')).toBeHidden();
    assert.equal(await page.evaluate(() => E.jsonDocToMarkdown(demo.editor.getJSON())), md);
  },

  async 'The title of a toggle is edited without touching the document'(open) {
    const page = await open({ md: 'Before\n\n:::toggle Title\nBody\n:::' });
    await page.locator('.n-ed-toggle-input').click();
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('X');
    assert.equal(await page.evaluate(() => demo.md()), 'Before\n\n:::toggle TitlX\nBody\n:::');
  },

  async 'A change from another person keeps the cursor'(open) {
    const page = await open({ md: 'First\n\nSecond\n\nThird' });
    await page.evaluate(() => {
      window.remote = undefined;
      demo.adapter.set({
        id: 'test',
        user: { id: 'ana', name: 'Ana', color: '#246', avatar: 'AN' },
        connect: (options) => {
          window.remote = options.onRemoteMarkdown;
          options.onStatusChange('synced');
        },
        broadcastMarkdown: (md) => (window.sent = md),
        broadcastPresence: () => undefined,
        disconnect: () => undefined,
      });
    });
    await page.waitForFunction(() => window.remote);
    await select(page, 10);
    const position = await page.evaluate(() => {
      window.remote('First one\n\nSecond\n\nThird!', { id: 'b', name: 'B', color: '#000', avatar: 'B' });
      return [demo.editor.state.selection.from, demo.editor.state.selection.$from.parent.textContent];
    });
    assert.deepEqual(position, [14, 'Second']);
    assert.equal(await page.evaluate(() => demo.md()), 'First one\n\nSecond\n\nThird!');
    // Undo does not remove what the other person wrote.
    await page.keyboard.type('X');
    await page.keyboard.press('ControlOrMeta+Z');
    assert.equal(await page.evaluate(() => demo.md()), 'First one\n\nSecond\n\nThird!');
    assert.equal(await page.evaluate(() => window.sent), 'First one\n\nSecond\n\nThird!');
  },

  async 'Comments keep their text and have different ids'(open) {
    const comments = JSON.stringify([
      { id: 'c-1', quote: 'brown fox', text: 'Old', author: 'Eve', avatar: 'EV', createdAt: '2026-01-02T10:00:00Z', resolved: false, replies: [] },
    ]);
    const page = await open({ md: 'The **brown** fox jumps', comments });
    await expect(page.locator('.n-ed-comment-mark')).toHaveCount(2);
    await select(page, { from: 15, to: 20 });
    await page.keyboard.press('ControlOrMeta+Alt+M');
    await expect(page.getByRole('textbox', { name: 'Comment' })).toBeFocused();
    await page.keyboard.type('New');
    await page.keyboard.press('ControlOrMeta+Enter');
    const saved = await page.evaluate(() => demo.comments());
    assert.equal(saved.length, 2);
    assert.equal(new Set(saved.map((comment) => comment.id)).size, 2);
    await page.evaluate(() => demo.source.set(true));
    await page.getByRole('textbox', { name: 'Markdown source' }).fill('The **brown** fox jumps high');
    await page.evaluate(() => demo.source.set(false));
    await expect(page.locator('.n-ed-comment-mark')).toHaveCount(3);
    await page.getByRole('button', { name: '“brown fox”' }).click();
    await expect(page.locator('.n-ed-comment-card.is-active')).toContainText('Old');
    await page.evaluate(() => demo.comments.set([]));
    await expect(page.locator('.n-ed-comment-mark')).toHaveCount(0);
  },

  async 'The source view changes the document in one undo step'(open) {
    const page = await open({ md: '# Title\n\nText' });
    await page.locator('.ProseMirror').click();
    await page.keyboard.press('ControlOrMeta+Shift+M');
    const source = page.getByRole('textbox', { name: 'Markdown source' });
    await expect(source).toBeFocused();
    await source.fill('# Title\n\n## Part\n\nText two');
    await expect(page.locator('.n-ed-outline-link')).toHaveText(['Title', 'Part']);
    await page.locator('.n-ed-outline-link').nth(1).click();
    assert.equal(await source.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)), '## Part');
    await page.keyboard.press('ControlOrMeta+Shift+M');
    await expect(page.locator('.ProseMirror h2')).toHaveText('Part');
    assert.match(await page.evaluate(() => demo.html), /Text two/);
    await page.evaluate(() => demo.editor.commands.undo());
    await expect(page.locator('.ProseMirror h2')).toHaveCount(0);
  },

  async 'The block menu works with the keyboard'(open) {
    const page = await open({ md: '' });
    const doc = page.getByRole('textbox', { name: 'Release notes' });
    await doc.click();
    await page.keyboard.type('/');
    const options = page.getByRole('option');
    await expect(options.first()).toHaveAttribute('aria-selected', 'true');
    assert.equal(await doc.getAttribute('aria-activedescendant'), await options.first().getAttribute('id'));
    await page.keyboard.press('ArrowUp');
    await expect(options.last()).toHaveAttribute('aria-selected', 'true');
    await expect(options.last()).toBeInViewport();
    await page.keyboard.press('Escape');
    await page.keyboard.type('quo');
    await expect(options).toHaveCount(0);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('/quot');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Said');
    assert.equal(await page.evaluate(() => demo.md()), '> Said');
  },

  async 'A command of the application replaces a built-in one'(open) {
    const page = await open({ md: '' });
    await page.evaluate(() => {
      demo.commands = [{ id: 'blockquote', title: 'Título', description: 'Quote', icon: '"', group: 'Blocks', keywords: ['quote'], run: (editor) => editor.commands.insertContent('mine') }];
      demo.readOnly.set(true);
    });
    await page.evaluate(() => demo.readOnly.set(false));
    await page.locator('.ProseMirror').click();
    await page.keyboard.type('/quote');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('/titulo');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => demo.md()), 'mine');
  },

  async 'Links are added, changed and removed'(open) {
    const page = await open({ md: 'Read the guide now' });
    await select(page, { from: 10, to: 15 });
    await page.keyboard.press('ControlOrMeta+K');
    const address = page.getByRole('textbox', { name: 'Link address' });
    await expect(address).toBeFocused();
    await page.keyboard.type('javascript:alert(1)');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert')).toBeVisible();
    await address.fill('example.com/a');
    await page.keyboard.press('Enter');
    await expect(page.locator('.ProseMirror')).toBeFocused();
    assert.equal(await page.evaluate(() => demo.md()), 'Read the [guide](https://example.com/a) now');
    await page.evaluate(() => demo.editor.commands.setTextSelection(12));
    await page.keyboard.press('ControlOrMeta+K');
    await expect(address).toHaveValue('https://example.com/a');
    await page.getByRole('button', { name: 'Remove link' }).click();
    assert.equal(await page.evaluate(() => demo.md()), 'Read the guide now');
  },

  async 'The toolbar has one Tab stop and shows its state'(open) {
    const page = await open({ md: 'Text', toolbar: '' });
    await page.locator('.ProseMirror').click();
    await expect(page.getByRole('button', { name: 'Undo' })).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Alt+F10');
    await expect(page.getByRole('button', { name: 'Heading 1' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.locator('.ProseMirror h2')).toHaveText('Text');
    await expect(page.getByRole('button', { name: 'Heading 2' }).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Undo' })).not.toHaveAttribute('aria-disabled');
    await expect(page.locator('.n-ed-toolbar button[tabindex="0"]')).toHaveCount(1);
  },

  async 'Blocks move with the keyboard and with their menu'(open) {
    const page = await open({ md: 'One\n\nTwo\n\nThree' });
    await page.getByText('Two').click();
    await page.keyboard.press('Alt+Shift+ArrowUp');
    await page.keyboard.type('!');
    assert.match(await page.evaluate(() => demo.md()), /^T?.*!.*\n\nOne\n\nThree$/);
    await page.getByText('Three').hover();
    const actions = page.getByRole('button', { name: 'Block actions' });
    await actions.click();
    await expect(page.getByRole('menuitem', { name: 'Move up' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await actions.click();
    await expect(page.getByRole('menuitem', { name: 'Move up' })).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    assert.doesNotMatch(await page.evaluate(() => demo.md()), /Three/);
    await expect(page.locator('.ProseMirror')).toBeFocused();
  },

  async 'The AI answer goes after the block'(open) {
    const page = await open({ md: 'One two\n\nEnd', global: '' });
    await select(page, 4);
    await page.evaluate(() => demo.root().openAiPanel());
    await expect(page.getByRole('dialog').getByRole('textbox')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Insert below' }).click();
    assert.equal(await page.evaluate(() => demo.md()), 'One two\n\nFrom the global provider\n\nEnd');
    // The editor takes the focus back in the next frame.
    await expect(page.locator('.ProseMirror')).toBeFocused();
    await page.evaluate(() => demo.root().openAiPanel());
    await expect(page.getByRole('dialog').getByRole('textbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.ProseMirror')).toBeFocused();
  },

  async 'Without a provider or people, their menus are not shown'(open) {
    const page = await open({ md: 'One two' });
    await select(page, { from: 1, to: 4 });
    await expect(page.locator('.n-ed-bubble')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask AI' })).toHaveCount(0);
    await page.evaluate(() => demo.root().openAiPanel());
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await select(page, 8);
    await page.keyboard.type(' @a');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await page.keyboard.type('/');
    await expect(page.getByRole('option', { name: 'Heading 1' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Neural AI' })).toHaveCount(0);
  },

  async 'The global configuration works'(open) {
    const page = await open({ md: '', global: '' });
    await expect(page.locator('.n-ed-outline')).toBeHidden();
    await expect(page.locator('.ProseMirror p')).toHaveAttribute('data-placeholder', 'Global placeholder');
  },

  async 'Every text can be translated'(open) {
    const page = await open({ md: '', es: '', toolbar: '' });
    await expect(page.getByRole('button', { name: 'Negrita' })).toBeVisible();
    await page.locator('.ProseMirror').click();
    await page.keyboard.type('/cita');
    await expect(page.getByRole('option').first()).toContainText('Cita');
  },

  async 'Rich blocks show their errors and keep the source'(open) {
    const flow = JSON.stringify({ nodes: [{ id: 'a', label: 'Start' }, { id: 'b' }], edges: [{ from: 'a', to: 'b' }] });
    const page = await open({ md: `:::flow\n${flow}\n:::\n\n:::chart\n{ broken\n:::` });
    await expect(page.locator('.n-ed-flow-node--tool')).toHaveCount(2);
    const chart = page.locator('.n-ed-embed--chart');
    await expect(chart.getByRole('status')).toBeVisible();
    assert.match(await page.evaluate(() => E.jsonDocToMarkdown(demo.editor.getJSON())), /\{ broken/);
    await chart.getByRole('button').last().click();
    const source = chart.getByRole('textbox');
    await expect(source).toBeFocused();
    await source.fill('{"title":"Sales","chartType":"bar","labels":["A"],"values":[3]}');
    await expect(chart.getByRole('status')).toBeHidden();
    await expect(chart.locator('.n-ed-embed-chart-canvas')).toHaveAttribute('aria-label', 'Sales: A 3');
    await page.keyboard.press('Escape');
    await expect(source).toBeHidden();
    await expect(chart.getByRole('button').last()).toBeFocused();
  },

  async 'The accents and the charts follow the theme of the page'(open) {
    const spec = '{"title":"Sales","chartType":"bar","labels":["A"],"values":[3]}';
    const page = await open({ md: `:::chart\n${spec}\n:::` });
    const bar = (color) => page.locator(`.n-ed-embed-chart-canvas path[fill="${color}"]`);
    const accent = () =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector('.n-ed-root')).getPropertyValue('--ne-accent').trim(),
      );
    await expect(bar('#7b5cf6')).toHaveCount(1);
    await page.evaluate(() => document.documentElement.style.setProperty('--n-text-2', '#5b4a3a'));
    for (const [scheme, color] of [['dark', '#f59e0b'], ['light', '#b45309'], ['light', '#0f766e']]) {
      await page.evaluate(([name, value]) => {
        const root = document.documentElement;
        root.setAttribute('data-n-theme', name);
        root.setAttribute('data-n-theme-preset', value);
        root.style.setProperty('--n-color-secondary', value);
      }, [scheme, color]);
      assert.equal(await accent(), color);
      await expect(bar(color)).toHaveCount(1);
      await expect(page.locator('.n-ed-embed-chart-canvas text[fill="#5b4a3a"]').first()).toBeVisible();
    }
  },

  async 'The auto theme takes the light surfaces and text of the page'(open) {
    const page = await open({});
    const root = page.locator('.n-ed-root');
    const style = (name, value) =>
      page.evaluate(([key, text]) => document.documentElement.style.setProperty(key, text), [name, value]);
    await page.evaluate(() => document.documentElement.setAttribute('data-n-theme', 'light'));
    // Without Angular UI, it has its own light colors.
    await expect(root).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await style('--n-surface-1', '#fffdf7');
    await style('--n-text-1', '#2b2118');
    await style('--n-color-danger', '#9f1239');
    await expect(root).toHaveCSS('background-color', 'rgb(255, 253, 247)');
    await expect(root).toHaveCSS('color', 'rgb(43, 33, 24)');
    assert.equal(
      await root.evaluate((element) => getComputedStyle(element).getPropertyValue('--ne-danger').trim()),
      '#9f1239',
    );
    await page.evaluate(() => document.querySelector('.n-ed-root').setAttribute('data-editor-theme', 'paper'));
    await expect(root).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  },

  async 'The text over the accent can be read with any accent'(open) {
    const page = await open({});
    const measure = async (accent) => {
      await page.evaluate((value) => {
        document.documentElement.style.setProperty('--n-color-secondary', value);
        document.querySelector('.n-ed-ai-send')?.remove();
        const button = document.createElement('button');
        button.className = 'n-ed-ai-send';
        document.querySelector('.n-ed-root').append(button);
      }, accent);
      return readContrast(page.locator('.n-ed-ai-send'));
    };
    assert.equal((await measure('#7b5cf6')).text, '255,255,255');
    assert.equal((await measure('#f59e0b')).text, '0,0,0');
    for (const accent of ACCENTS) {
      const { contrast } = await measure(accent);
      assert.ok(contrast >= 4.5, `${accent}: ${contrast.toFixed(2)}`);
    }
  },

  async 'The initials of each person can be read over their color'(open) {
    const page = await open({});
    await page.evaluate((colors) => {
      demo.adapter.set({
        connect: (handlers) => {
          handlers.onStatusChange('synced');
          handlers.onPeersChange(colors.map((color, id) => ({ id: `${id}`, name: `P${id}`, avatar: `P${id}`, color })));
        },
        disconnect: () => {},
        broadcastMarkdown: () => {},
        broadcastCursor: () => {},
      });
    }, ACCENTS);
    const avatars = page.locator('.n-ed-peer-stack .n-ed-peer-avatar');
    await expect(avatars).toHaveCount(ACCENTS.length);
    await expect(avatars.nth(ACCENTS.indexOf('#f59e0b'))).toHaveCSS('background-color', 'rgb(245, 158, 11)');
    for (const [index, color] of ACCENTS.entries()) {
      const { contrast } = await readContrast(avatars.nth(index));
      assert.ok(contrast >= 4.5, `${color}: ${contrast.toFixed(2)}`);
    }
  },

  async 'The keyboard scrolls a wide diagram or formula'(open) {
    const wide = Array.from({ length: 30 }, (_, index) => `x_{${index}}`).join('+');
    const md = `Text\n\n:::flow\n${WIDE_FLOW}\n:::\n\n$$\n${wide}\n$$\n\n$$\nx\n$$`;
    for (const query of [{ md }, { md, readonly: '' }]) {
      const page = await open(query);
      await page.setViewportSize({ width: 420, height: 900 });
      const stage = page.locator('.n-ed-flow-stage');
      const formulas = page.locator('.n-ed-math-preview');
      const before = await page.evaluate(() => demo.md());
      for (const [preview, name] of [[stage, /flow/i], [formulas.first(), /formula/i]]) {
        await expect(preview).toHaveAttribute('tabindex', '0');
        await expect(preview).toHaveRole('group');
        await expect(preview).toHaveAccessibleName(name);
        await preview.focus();
        await page.keyboard.press('ArrowRight');
        await expect.poll(() => preview.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
        await page.keyboard.press('Backspace');
        await page.keyboard.press('x');
        await expect(preview).toBeFocused();
      }
      assert.equal(await page.evaluate(() => demo.md()), before);
      await expect(formulas.last()).not.toHaveAttribute('tabindex');

      await page.getByRole('button', { name: 'Before' }).focus();
      await page.setViewportSize({ width: 1280, height: 900 });
      await expect(stage).not.toHaveAttribute('tabindex');
      await expect(stage).not.toHaveAttribute('role');
    }
  },

  async 'Tab reaches wide code only in read-only mode'(open) {
    const md = `\`\`\`ts\n${'word '.repeat(80)}\n\`\`\`\n\n\`\`\`ts\nshort\n\`\`\``;
    const page = await open({ md, readonly: '' });
    const [wide, short] = [page.locator('pre').first(), page.locator('pre').last()];
    await expect(wide).toHaveAttribute('tabindex', '0');
    await expect(wide).toHaveRole('group');
    await expect(wide).toHaveAccessibleName('Code block');
    await expect(short).not.toHaveAttribute('tabindex');

    await page.locator('.n-ed-codeblock .n-ed-rich-btn').first().focus();
    await page.keyboard.press('Tab');
    await expect(wide).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => wide.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);

    // The code is edited as before, also when the document stops being read-only.
    await page.evaluate(() => demo.readOnly.set(false));
    await expect(wide).not.toHaveAttribute('tabindex');
    await expect(wide).not.toHaveAttribute('role');
    await wide.click({ position: { x: 30, y: 20 } });
    await expect(page.locator('.ProseMirror')).toBeFocused();
    await page.keyboard.type('new');
    assert.match(await page.evaluate(() => demo.md()), /^```ts\n[word ]*new[word ]*\n```/);
    await expect(wide).not.toHaveAttribute('tabindex');
    await page.evaluate(() => demo.readOnly.set(true));
    await expect(wide).toHaveAttribute('tabindex', '0');
  },

  async 'A click on a wide diagram selects its block'(open) {
    const page = await open({ md: `Text\n\n:::flow\n${WIDE_FLOW}\n:::` });
    await page.setViewportSize({ width: 420, height: 900 });
    const stage = page.locator('.n-ed-flow-stage');
    await expect(stage).toHaveAttribute('tabindex', '0');
    await stage.click();
    await expect(page.locator('.ProseMirror')).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(stage).toHaveCount(0);
    assert.equal(await page.evaluate(() => demo.md()), 'Text');
  },

  async 'A diagram cannot run scripts and says when it has an error'(open) {
    const page = await open({ md: '```mermaid\nflowchart LR\n  A-->B\n  click A href "javascript:alert(1)"\n```' });
    await expect(page.locator('.n-ed-mermaid-preview svg')).toBeVisible({ timeout: 15000 });
    assert.doesNotMatch(await page.locator('.n-ed-mermaid-preview').innerHTML(), /javascript:/);
    await page.getByRole('button', { name: /^Edit/ }).click();
    await page.locator('.n-ed-rich-textarea').fill('flowchart LR\n  A--');
    await expect(page.locator('.n-ed-mermaid').getByRole('status')).toBeVisible();
    await expect(page.locator('.n-ed-mermaid-preview svg')).toBeVisible();
  },

  async 'Images are uploaded in the place where they were pasted'(open) {
    const page = await open({ md: 'One\n\nTwo' });
    await page.evaluate((png) => {
      demo.upload.set((file) =>
        file.name === 'bad.png'
          ? Promise.reject(new Error('Too big'))
          : new Promise((resolve) => (window.finish = () => resolve(png))),
      );
    }, PNG);
    await page.evaluate(() => {
      demo.editor.chain().focus().setTextSelection(4).run();
      const data = new DataTransfer();
      data.items.add(new File(['x'], 'bad.png', { type: 'image/png' }));
      data.items.add(new File(['x'], 'photo.png', { type: 'image/png' }));
      demo.editor.view.dom.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await page.waitForFunction(() => window.finish);
    await page.evaluate(() => {
      demo.editor.commands.insertContentAt(0, '<p>Zero</p>');
      window.finish();
    });
    await expect(page.locator('.ProseMirror img')).toHaveAttribute('alt', 'photo');
    assert.match(await page.evaluate(() => demo.md()), /^Zero\n\nOne\n\n!\[photo\]\(data:.*\)\n\nTwo$/);
    assert.equal(await page.evaluate(() => demo.uploadError.file.name), 'bad.png');
  },

  async 'Code can be indented by lines'(open) {
    const page = await open({ md: '```ts\na\nb\n```' });
    await select(page, { from: 1, to: 4 });
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => demo.md()), '```ts\n  a\n  b\n```');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => demo.md()), '```ts\na\nb\n```');
  },

  async 'The editor is a form control'(open) {
    const page = await open({ form: '' });
    await expect(page.locator('.ProseMirror')).toHaveText('From the form');
    assert.deepEqual(await page.evaluate(() => [demo.control.dirty, demo.control.touched]), [false, false]);
    await page.locator('.ProseMirror').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('New');
    assert.equal(await page.evaluate(() => demo.control.value), 'New');
    await page.getByRole('button', { name: 'After' }).focus();
    assert.deepEqual(await page.evaluate(() => [demo.control.dirty, demo.control.touched]), [true, true]);
    await page.evaluate(() => demo.control.setValue('# Set'));
    await expect(page.locator('.ProseMirror h1')).toHaveText('Set');
    await page.evaluate(() => demo.control.disable());
    await expect(page.locator('.ProseMirror')).toHaveAttribute('contenteditable', 'false');
  },
};

/** Opens the test application and runs the tests, several at a time. */
export async function runEditorBrowserTests({ browser, script, css, only = '' }) {
  const open = (context) => async (query = {}) => {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => context.errors.push(error.message));
    await page.route('http://editor.test/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><style>${css}</style><test-app></test-app></html>`,
      }),
    );
    await page.goto(`http://editor.test/?${new URLSearchParams(query)}`);
    await page.addScriptTag({ content: script });
    await page.locator('.ProseMirror').waitFor();
    return page;
  };

  const pending = Object.entries(TESTS).filter(([name]) => name.includes(only));
  const failures = [];
  const total = pending.length;
  const worker = async () => {
    for (let next = pending.shift(); next; next = pending.shift()) {
      const [name, test] = next;
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      context.errors = [];
      try {
        await test(open(context));
        assert.deepEqual(context.errors, [], 'The page had errors.');
        console.log(`✓ ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`✗ ${name}\n${error.stack}`);
      }
      await context.close();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (failures.length > 0) throw new Error(`${failures.length} of ${total} editor tests failed.`);
  console.log(`${total} editor browser tests passed.`);
}
