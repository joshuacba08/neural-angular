import { computed, signal, type Signal } from '@angular/core';

export interface Photo {
  name: string;
  src: string;
}
export interface Album {
  name: string;
  photos: readonly Photo[];
}

export class AlbumNavigator {
  private readonly current = signal<string | null>(null);
  readonly album = computed(() =>
    this.albums().find((album) => album.name === this.current()),
  );
  readonly trail = computed(() => {
    const album = this.album();
    return album
      ? [{ label: 'Library' }, { label: album.name }]
      : [{ label: 'Library' }];
  });
  constructor(private readonly albums: Signal<readonly Album[]>) {}
  open(album: Album) {
    this.current.set(album.name);
  }
  home() {
    this.current.set(null);
  }
}
