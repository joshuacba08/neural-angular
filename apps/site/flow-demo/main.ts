import { reflectComponentType, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  N_FLOW_MESSAGES_ES,
  provideNFlowMessages,
} from '@neuralangular/angular-flow';
import { provideNeuralIcons } from '@neuralangular/angular-ui';

import { followSiteTheme } from '../bookings-app/embed';

/** The examples of the guide. The page shows the same files as their code. */
const EXAMPLES: Record<string, () => Promise<Type<unknown>>> = {
  menu: () => import('./examples/menu').then((m) => m.MenuFlow),
  arrange: () => import('./examples/arrange').then((m) => m.ArrangeFlow),
  commands: () => import('./examples/commands').then((m) => m.CommandsFlow),
  clipboard: () => import('./examples/clipboard').then((m) => m.TwoFlows),
  permissions: () =>
    import('./examples/permissions').then((m) => m.PermissionsFlow),
  route: () => import('./examples/route').then((m) => m.RouteFlow),
  labels: () => import('./examples/labels').then((m) => m.LabelsFlow),
  markers: () => import('./examples/markers').then((m) => m.MarkersFlow),
  rules: () => import('./examples/rules').then((m) => m.RulesFlow),
  tree: () => import('./examples/tree').then((m) => m.TreeFlow),
  shapes: () => import('./examples/shapes').then((m) => m.ShapesFlow),
  palette: () => import('./examples/palette').then((m) => m.PaletteFlow),
  symbols: () => import('./examples/symbols').then((m) => m.SymbolsFlow),
  properties: () =>
    import('./examples/properties').then((m) => m.PropertiesFlow),
  lanes: () => import('./examples/lanes').then((m) => m.LanesFlow),
  layers: () => import('./examples/layers').then((m) => m.LayersFlow),
  search: () => import('./examples/search').then((m) => m.SearchFlow),
  layouts: () => import('./examples/layouts').then((m) => m.LayoutsFlow),
  'mind-map': () => import('./examples/mind-map').then((m) => m.MindMapFlow),
  timeline: () => import('./examples/timeline').then((m) => m.TimelineFlow),
  worker: () => import('./examples/worker').then((m) => m.WorkerFlow),
  image: () => import('./examples/image').then((m) => m.ImageFlow),
  print: () => import('./examples/print').then((m) => m.PrintFlow),
  saved: () => import('./examples/saved').then((m) => m.SavedFlow),
  tables: () => import('./examples/tables').then((m) => m.TablesFlow),
  classes: () => import('./examples/classes').then((m) => m.ClassesFlow),
  bpmn: () => import('./examples/bpmn').then((m) => m.BpmnFlow),
  spanish: () => import('./examples/spanish').then((m) => m.SpanishFlow),
};

async function start(): Promise<void> {
  const name = new URLSearchParams(location.search).get('example') ?? '';
  const example = Object.hasOwn(EXAMPLES, name) ? name : 'menu';
  const component = await EXAMPLES[example]!();

  const host = document.createElement(
    reflectComponentType(component)!.selector,
  );
  host.className = 'example';
  document.querySelector('app-root')!.replaceWith(host);

  await bootstrapApplication(component, {
    providers: [
      provideNeuralIcons(),
      name === 'spanish' ? provideNFlowMessages(N_FLOW_MESSAGES_ES) : [],
    ],
  });
}

followSiteTheme();
start().catch(console.error);
