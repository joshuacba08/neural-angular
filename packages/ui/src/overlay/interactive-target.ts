const interactive =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';

/** Whether an event started in a control inside the element that handles it. */
export function isInnerControl(event: Event): boolean {
  const row = event.currentTarget as Element | null;
  const control = (event.target as Element | null)?.closest(
    `${interactive}, label`,
  );
  return !!row && !!control && control !== row && row.contains(control);
}

/**
 * Element that screen readers announce for a trigger directive: the host, or
 * the control inside it when the host is a wrapper such as `n-button`.
 */
export function interactiveTarget(host: HTMLElement): HTMLElement {
  return host.matches(interactive)
    ? host
    : (host.querySelector<HTMLElement>(interactive) ?? host);
}
