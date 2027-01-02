/** How a link relates to the current URL. */
export interface NavbarUrlMatch {
  /** Whether the link leads to this same page, not to one that contains it. */
  page: boolean;
  /** The link with the highest number is the closest one to the URL. */
  score: number;
}

/** Returns an address as a URL, or `null` if it is not valid. */
export function parseUrl(address: string, base?: string): URL | null {
  try {
    return new URL(address, base);
  } catch {
    return null;
  }
}

/**
 * Compares a link with the current URL. Without `exact`, a link also matches
 * the pages below it: `/docs` matches `/docs/api`, but not `/docs-old`. The
 * link to the home page would match every page, so it is always exact.
 */
export function matchUrl(
  link: URL,
  current: URL,
  home: URL,
  exact: boolean,
): NavbarUrlMatch | null {
  if (link.origin !== current.origin) {
    return null;
  }
  const target = routeOf(link);
  const route = routeOf(current);
  const path = pathOf(target);
  const page = path === pathOf(route);
  const onlyPage =
    exact || path === '' || path === pathOf(routeOf(home)) || !!target.hash;
  if (!page && (onlyPage || !pathOf(route).startsWith(`${path}/`))) {
    return null;
  }
  for (const [name, value] of target.searchParams) {
    if (!route.searchParams.getAll(name).includes(value)) {
      return null;
    }
  }
  if (target.hash && target.hash !== route.hash) {
    return null;
  }
  return { page, score: (path + target.search + target.hash).length };
}

/** With `withHashLocation()` the route is inside the hash: `/#/docs`. */
function routeOf(url: URL): URL {
  return url.hash.startsWith('#/')
    ? (parseUrl(url.origin + url.hash.slice(1)) ?? url)
    : url;
}

/** The path without matrix parameters or the last slash. */
function pathOf(url: URL): string {
  return url.pathname.replace(/;[^/]*/g, '').replace(/\/+$/, '');
}
