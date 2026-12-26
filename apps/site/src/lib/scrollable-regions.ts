/** Parts of a page that can be wider than the screen: code and tables. */
const SELECTOR = [
  'pre:not([contenteditable] pre)',
  'pre code:not([contenteditable] code)',
  '.ngd-install-strip code',
  '.doc-table-wrap',
  '.tokens-table-wrapper',
].join();

/** Name of a scrollable part, from the title around it. */
function nameOf(element: HTMLElement): string {
  if (element.matches('.doc-table-wrap, .tokens-table-wrapper')) return 'Table';
  const title = element
    .closest('.doc-code-card, .ned-code-card')
    ?.querySelector('.doc-code-title, .ned-code-head span')
    ?.textContent?.trim();
  return title ? `Code: ${title}` : 'Code';
}

/** Lets the keyboard scroll a part only while its content does not fit. */
function update(element: HTMLElement): void {
  const scrolls =
    (element.scrollWidth > element.clientWidth + 1 &&
      /auto|scroll/.test(getComputedStyle(element).overflowX)) ||
    (element.scrollHeight > element.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(element).overflowY));
  if (scrolls && !element.hasAttribute('tabindex')) {
    element.dataset.scrollRegion = '';
    element.tabIndex = 0;
    if (!element.hasAttribute('role')) element.setAttribute('role', 'group');
    if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', nameOf(element));
  } else if (!scrolls && element.dataset.scrollRegion !== undefined) {
    delete element.dataset.scrollRegion;
    for (const name of ['tabindex', 'role', 'aria-label']) element.removeAttribute(name);
  }
}

/** Follows the size and the text of every code block and table of the page. */
export function watchScrollableRegions(): void {
  const sizes = new ResizeObserver((entries) =>
    entries.forEach(({ target }) => update(target as HTMLElement)),
  );
  const texts = new MutationObserver((changes) => {
    const changed = new Set<HTMLElement>();
    for (const { target } of changes) {
      const element = target instanceof HTMLElement ? target : target.parentElement;
      for (let part = element?.closest<HTMLElement>(SELECTOR); part; ) {
        changed.add(part);
        part = part.parentElement?.closest<HTMLElement>(SELECTOR);
      }
    }
    changed.forEach(update);
  });
  document.querySelectorAll<HTMLElement>(SELECTOR).forEach((element) => {
    sizes.observe(element);
    texts.observe(element, { childList: true, characterData: true, subtree: true });
  });
}
