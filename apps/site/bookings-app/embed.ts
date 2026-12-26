/** Keeps the demo in the same light or dark theme as the page that embeds it. */
export function followSiteTheme(): void {
  const host = window.frameElement?.ownerDocument.documentElement;
  if (!host) return;

  const sync = () => {
    document.documentElement.dataset['nTheme'] =
      host.dataset['siteTheme'] === 'light' ? 'light' : 'dark';
  };
  sync();
  new MutationObserver(sync).observe(host, {
    attributeFilter: ['data-site-theme'],
  });
}
