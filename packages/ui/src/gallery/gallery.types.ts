export interface NGalleryItem {
  src: string;
  thumbnailSrc?: string;
  alt: string;
  title?: string;
  description?: string;
  meta?: string;
}

export type NGalleryThumbnailPosition = 'bottom' | 'top' | 'left' | 'right';
