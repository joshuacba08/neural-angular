import { Component, signal } from '@angular/core';
import {
  NAutoComplete,
  NCascadeSelect,
  NTreeSelect,
} from '@neuralangular/angular-ui';

/** Fields whose panel must show outside of the container that clips them. */
@Component({
  selector: 'app-overlay-panel-fields',
  imports: [NAutoComplete, NCascadeSelect, NTreeSelect],
  template: `
    <section aria-label="Field panels">
      <div
        data-testid="clip-box"
        style="height: 110px; overflow: auto; width: 320px"
      >
        <n-autocomplete label="Boxed city" [suggestions]="cities" />
        <n-cascade-select
          label="Boxed zone"
          [options]="zones"
          [(value)]="zone"
        />
        <n-tree-select
          label="Boxed folder"
          filter
          [options]="folders"
          [(value)]="folder"
        />
        <div style="height: 400px"></div>
      </div>
      <output aria-label="Boxed zone value">{{ zone() }}</output>
      <output aria-label="Boxed folder value">{{ folder() }}</output>

      <div style="width: 200px; margin-inline-start: auto">
        <n-cascade-select label="Edge zone" [options]="zones" />
      </div>
      <div style="width: 200px">
        <n-tree-select
          label="Growing folders"
          selectionMode="multiple"
          display="chip"
          [options]="folders"
        />
      </div>
      <button type="button">After panels</button>
    </section>
  `,
})
export class OverlayPanelFields {
  protected readonly cities = ['Lima', 'Bogotá', 'Quito', 'Madrid'];
  protected readonly zone = signal<string | null>(null);
  protected readonly folder = signal<string | string[] | null>(null);
  protected readonly zones = [
    {
      label: 'Europe',
      children: [
        { label: 'Spain', children: [{ label: 'Madrid', value: 'mad' }] },
        { label: 'France', children: [{ label: 'Paris', value: 'par' }] },
      ],
    },
    { label: 'Asia', children: [{ label: 'Japan', value: 'jp' }] },
  ];
  protected readonly folders = [
    { key: 'documents', label: 'Documents' },
    { key: 'photographs', label: 'Photographs' },
    { key: 'recordings', label: 'Recordings' },
    { key: 'spreadsheets', label: 'Spreadsheets' },
  ];
}
