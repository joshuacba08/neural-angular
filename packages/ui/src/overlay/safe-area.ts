/**
 * Distance from a screen edge, in pixels, plus the space that a notch or a
 * system bar covers on that side.
 */
export function safeAreaGap(
  side: 'top' | 'right' | 'bottom' | 'left',
  pixels: number,
): string {
  return `calc(${pixels}px + var(--n-safe-${side}, 0px))`;
}
