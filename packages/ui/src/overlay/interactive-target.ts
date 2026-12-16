const interactive =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';

/**
 * Element that screen readers announce for a trigger directive: the host, or
 * the control inside it when the host is a wrapper such as `n-button`.
 */
export function interactiveTarget(host: HTMLElement): HTMLElement {
  return host.matches(interactive)
    ? host
    : (host.querySelector<HTMLElement>(interactive) ?? host);
}
