import { afterNextRender, type Injector } from '@angular/core';
import { logicalKey } from '../overlay/direction.js';

const ITEM = '[role="menuitem"]';
const CONTAINER = '[role="menu"], [role="menubar"]';

/** Returns the item that stays in the tab order: the last focused one, or the first enabled one. */
export function menuTabStop<T extends { disabled?: boolean; separator?: boolean }>(
  items: readonly T[],
  focused: T | null,
): T | null {
  const enabled = items.filter((item) => !item.disabled && !item.separator);
  return focused && enabled.includes(focused) ? focused : (enabled[0] ?? null);
}

/** Focuses the first (or last) enabled item of the first menu inside `root`. */
export function focusMenuItem(
  root: HTMLElement | null | undefined,
  position: 'first' | 'last' = 'first',
): void {
  const menu = root?.matches(CONTAINER)
    ? root
    : root?.querySelector<HTMLElement>(CONTAINER);
  if (menu) {
    menuItems(menu).at(position === 'first' ? 0 : -1)?.focus();
  }
}

/** Returns focus to `trigger` when it would otherwise be lost with the closing popup. */
export function restoreMenuFocus(
  popup: HTMLElement,
  trigger: HTMLElement | null,
): void {
  if (popup.contains(popup.ownerDocument.activeElement)) {
    trigger?.focus();
  }
}

/**
 * Implements the WAI-ARIA menu and menubar keyboard patterns on rendered items.
 * Items open and close their submenu through their own click handler.
 * Returns whether the key was handled.
 */
export function handleMenuKeydown(
  event: KeyboardEvent,
  injector: Injector,
): boolean {
  const item = (event.target as HTMLElement | null)?.closest<HTMLElement>(ITEM);
  const menu = item?.closest<HTMLElement>(CONTAINER);
  if (!item || !menu || event.ctrlKey || event.altKey || event.metaKey) {
    return false;
  }

  const handled = navigate(logicalKey(event, menu), item, menu, injector);
  if (handled) {
    event.preventDefault();
    event.stopPropagation();
  }
  return handled;
}

function navigate(
  key: string,
  item: HTMLElement,
  menu: HTMLElement,
  injector: Injector,
): boolean {
  const horizontal = isHorizontal(menu);
  const parent = parentItem(menu);

  switch (key) {
    case 'Home':
      focusMenuItem(menu, 'first');
      return true;
    case 'End':
      focusMenuItem(menu, 'last');
      return true;
    case 'Enter':
    case ' ':
      if (hasSubmenu(item)) {
        openSubmenu(item, injector);
        return true;
      }
      activate(item, topMenu(menu));
      return true;
    case 'Escape':
      if (parent) {
        closeSubmenu(parent);
        return true;
      }
      if (isOpen(item)) {
        item.click();
        return true;
      }
      return false;
    case 'ArrowDown':
    case 'ArrowUp':
      if (!horizontal) {
        moveFocus(item, menu, key === 'ArrowDown' ? 1 : -1);
        return true;
      }
      if (hasSubmenu(item)) {
        openSubmenu(item, injector, key === 'ArrowDown' ? 'first' : 'last');
        return true;
      }
      return false;
    case 'ArrowRight':
    case 'ArrowLeft': {
      const step = key === 'ArrowRight' ? 1 : -1;
      if (horizontal) {
        moveFocus(item, menu, step);
        return true;
      }
      if (step === 1 && hasSubmenu(item)) {
        openSubmenu(item, injector);
        return true;
      }
      const bar = topMenu(menu);
      if (isHorizontal(bar) && (step === 1 || parentMenu(menu) === bar)) {
        // Leave the dropdown and continue along the menubar.
        const root = rootItem(item, bar);
        if (root) {
          moveFocus(root, bar, step);
          return true;
        }
      }
      if (step === -1 && parent) {
        closeSubmenu(parent);
        return true;
      }
      return false;
    }
    default:
      return key.length === 1 && key !== ' ' && focusByText(key, item, menu);
  }
}

function menuItems(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>(ITEM)).filter(
    (item) =>
      item.closest(CONTAINER) === menu && !item.hasAttribute('disabled'),
  );
}

function activate(item: HTMLElement, top: HTMLElement): void {
  const root = rootItem(item, top);
  item.click();
  // Activating an item removes its dropdown, so keep focus on the root item.
  if (root && root !== item && top.contains(top.ownerDocument.activeElement)) {
    root.focus();
  }
}

function moveFocus(item: HTMLElement, menu: HTMLElement, step: 1 | -1): void {
  const items = menuItems(menu);
  const next = items[(items.indexOf(item) + step + items.length) % items.length];
  const open = isHorizontal(menu) ? items.find(isOpen) : undefined;
  next?.focus();

  // An open menubar keeps showing the dropdown of the focused item.
  if (open && next && open !== next) {
    (hasSubmenu(next) ? next : open).click();
  }
}

function focusByText(
  key: string,
  item: HTMLElement,
  menu: HTMLElement,
): boolean {
  const items = menuItems(menu);
  const start = items.indexOf(item) + 1;
  const match = [...items.slice(start), ...items.slice(0, start)].find((entry) =>
    (entry.getAttribute('aria-label') ?? entry.textContent ?? '')
      .trim()
      .toLocaleLowerCase()
      .startsWith(key.toLocaleLowerCase()),
  );
  match?.focus();
  return !!match;
}

function openSubmenu(
  item: HTMLElement,
  injector: Injector,
  position: 'first' | 'last' = 'first',
): void {
  if (!isOpen(item)) {
    item.click();
  }
  afterNextRender(
    () => focusMenuItem(item.parentElement?.querySelector(CONTAINER), position),
    { injector },
  );
}

function closeSubmenu(parent: HTMLElement): void {
  parent.focus();
  if (isOpen(parent)) {
    parent.click();
  }
}

function hasSubmenu(item: HTMLElement): boolean {
  return item.getAttribute('aria-haspopup') === 'menu';
}

function isOpen(item: HTMLElement): boolean {
  return item.getAttribute('aria-expanded') === 'true';
}

function isHorizontal(menu: HTMLElement): boolean {
  return (
    menu.getAttribute('role') === 'menubar' &&
    menu.getAttribute('aria-orientation') !== 'vertical'
  );
}

function parentMenu(menu: HTMLElement): HTMLElement | null {
  return menu.parentElement?.closest<HTMLElement>(CONTAINER) ?? null;
}

function topMenu(menu: HTMLElement): HTMLElement {
  const parent = parentMenu(menu);
  return parent ? topMenu(parent) : menu;
}

/** A submenu is rendered next to its parent item, inside the same list entry. */
function parentItem(menu: HTMLElement): HTMLElement | null {
  return parentMenu(menu)
    ? (menu.parentElement
        ?.closest('li')
        ?.querySelector<HTMLElement>(`:scope > ${ITEM}`) ?? null)
    : null;
}

function rootItem(item: HTMLElement, bar: HTMLElement): HTMLElement | undefined {
  return menuItems(bar).find((root) => root.parentElement?.contains(item));
}
