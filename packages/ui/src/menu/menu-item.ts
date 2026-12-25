import type { NMenuItem } from './menu.types.js';

/** Value of `aria-current` for an entry, which else only a color would show. */
export function menuCurrent(item: NMenuItem): 'page' | 'true' | null {
  return item.active ? (item.url ? 'page' : 'true') : null;
}

/** Whether a menu can scroll: a scrolling box would cut the submenus beside it. */
export function menuScrolls(items: readonly NMenuItem[]): boolean {
  return !items.some((item) => item.items?.length);
}

/** Whether a pointer can hover. A tap also sends the events of a hover. */
export function canHover(event: Event): boolean {
  return (event as PointerEvent).pointerType !== 'touch';
}

/** Whether a mouse made the click, and not a tap or the keyboard. */
export function isMouseClick(event: Event): boolean {
  return (event as PointerEvent).pointerType === 'mouse';
}
