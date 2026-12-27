import { Component, input, output } from '@angular/core';
import {
  NBreadcrumb,
  NButton,
  NCard,
  NEmptyState,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import { AlbumNavigator, type Album, type Photo } from './library.navigator';
export * from './library.navigator';

@Component({
  selector: 'n-asset-library',
  imports: [NBreadcrumb, NButton, NCard, NEmptyState],
  templateUrl: './library.html',
  styleUrl: '../shared/workspace.css',
  styles: `
    img {
      display: block;
      width: 100%;
      aspect-ratio: 1.5;
      object-fit: cover;
      border-radius: var(--n-radius-md);
    }
    .line {
      border: 0;
      padding-bottom: 0;
    }
    strong {
      overflow-wrap: anywhere;
    }
  `,
})
export class AssetLibrary {
  readonly albums = input.required<readonly Album[]>();
  readonly picked = output<Photo>();
  readonly nav = new AlbumNavigator(this.albums);

  constructor() {
    injectStepFocus(this.nav.album);
  }
}
