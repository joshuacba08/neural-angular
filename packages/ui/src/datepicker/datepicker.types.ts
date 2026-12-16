/** Calendar always visible, or a field that opens it. */
export type NDatePickerDisplay = 'inline' | 'popup';

/** Blocked days: a list of dates, or a function that returns `true` for them. */
export type NDisabledDates = readonly Date[] | ((date: Date) => boolean);
