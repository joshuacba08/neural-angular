import type { NSchedulerColor } from '@neuralangular/angular-scheduler/core';

const THEME_COLORS: readonly string[] = [
  'primary',
  'secondary',
  'tertiary',
  'success',
  'warning',
  'danger',
  'neutral',
];

/** Returns the CSS color of an event. */
export function eventColor(color: NSchedulerColor = 'primary'): string {
  return THEME_COLORS.includes(color) ? `var(--ns-${color})` : color;
}
