import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

/** Application that the tests open. `editor-browser-check.mjs` bundles it. */
export const EDITOR_TEST_APP = `
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as E from '@neuralangular/angular-editor';

const options = new URLSearchParams(location.search);
window.E = E;
class Demo {
  md = signal(options.get('md') ?? 'Hello world');
  comments = signal(JSON.parse(options.get('comments') ?? '[]'));
  readOnly = signal(options.has('readonly'));
  source = signal(false);
  adapter = signal(undefined);
  commands = [];
  editor;
  html;
  root = () => window.ng.getComponent(document.querySelector('n-editor-root'));
  constructor() { window.demo = this; }
}
Component({
  selector: 'test-app',
  imports: [E.NEditor],
  template: \`
    <button>Before</button>
    <n-editor [(markdown)]="md" [(comments)]="comments" [(sourceMode)]="source" [readOnly]="readOnly()"
      [collabAdapter]="adapter()" [slashCommands]="commands" [showToolbar]="\${options.has('toolbar')}"
      showPresenceBar (editorReady)="editor = $event" (htmlChange)="html = $event" />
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
