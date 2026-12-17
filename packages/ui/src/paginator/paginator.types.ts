export interface NPaginatorState {
  /** Page number, starting at 0. */
  page: number;
  /** Position of the first record of the page, starting at 0. */
  first: number;
  /** Records per page. */
  rows: number;
  pageCount: number;
}
