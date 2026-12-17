/** Slides of an `n-carousel` in windows up to a width. */
export interface NCarouselResponsiveOption {
  /** Maximum width of the window, such as `768px`. Use the same unit in all. */
  breakpoint: string;
  /** Number of slides visible at once. */
  numVisible: number;
  /** Number of slides to move per page. By default, all the visible ones. */
  numScroll?: number;
}

export interface NCarouselPageEvent {
  page: number;
  pageCount: number;
}
