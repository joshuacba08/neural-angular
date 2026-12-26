const DAY = 86_400_000;

// #region dates
/** ISO days compare correctly as plain strings, with no time zone involved. */
export interface DateRange {
  checkIn: string;
  checkOut: string;
}

export function nightsBetween({ checkIn, checkOut }: DateRange): number {
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / DAY;
  return nights > 0 ? nights : 0;
}

/** Checking out on the day someone else checks in is not a clash. */
export function overlaps(a: DateRange, b: DateRange): boolean {
  return a.checkIn < b.checkOut && b.checkIn < a.checkOut;
}
// #endregion

/** Today in the visitor's time zone, moved by a number of days. */
export function isoDay(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toIsoDay(date);
}

export function toIsoDay(date: Date | null | undefined): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDay(iso: string | undefined): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}
