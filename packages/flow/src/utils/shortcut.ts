interface ParsedShortcut {
  mod: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

/** What Shift writes with these keys on a keyboard that has them together. */
const SHIFTED: Readonly<Record<string, string>> = { '[': '{', ']': '}' };

function parse(shortcut: string): ParsedShortcut {
  // The last key can be a plus sign, as in `Mod++`.
  const parts = shortcut.split(/\+(?!$)/).map((part) => part.trim());
  const key = (parts.pop() ?? '').toLowerCase();
  const modifiers = parts.map((part) => part.toLowerCase());
  return {
    mod: modifiers.includes('mod'),
    alt: modifiers.includes('alt'),
    shift: modifiers.includes('shift'),
    key: key === 'space' ? ' ' : key,
  };
}

/** Whether the keys of the event are the ones of a shortcut such as `Mod+Shift+Z`. */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: string,
): boolean {
  const wanted = parse(shortcut);
  const key = event.key.toLowerCase();
  // Some keyboards need Shift to write a sign, such as the slash.
  const anyShift = !wanted.shift && /^[^\p{L}\s]$/u.test(wanted.key);
  return (
    (event.ctrlKey || event.metaKey) === wanted.mod &&
    event.altKey === wanted.alt &&
    (anyShift || event.shiftKey === wanted.shift) &&
    (key === wanted.key || (wanted.shift && key === SHIFTED[wanted.key]))
  );
}

function isApple(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad/i.test(navigator.platform ?? '')
  );
}

/** Writes a shortcut as people know it: `Ctrl+Shift+Z`, or `⇧⌘Z` on a Mac. */
export function formatShortcut(shortcut: string): string {
  const { mod, alt, shift, key } = parse(shortcut);
  const name = key === ' ' ? 'Space' : key[0].toUpperCase() + key.slice(1);
  return isApple()
    ? `${alt ? '⌥' : ''}${shift ? '⇧' : ''}${mod ? '⌘' : ''}${name}`
    : `${mod ? 'Ctrl+' : ''}${alt ? 'Alt+' : ''}${shift ? 'Shift+' : ''}${name}`;
}

/** Writes a shortcut as `aria-keyshortcuts` needs it. */
export function ariaShortcut(shortcut: string): string {
  const { mod, alt, shift, key } = parse(shortcut);
  const name =
    key === ' ' ? 'Space' : key === '+' ? 'Plus' : key[0].toUpperCase() + key.slice(1);
  return [
    mod && (isApple() ? 'Meta' : 'Control'),
    alt && 'Alt',
    shift && 'Shift',
    name,
  ]
    .filter(Boolean)
    .join('+');
}
