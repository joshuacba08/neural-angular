interface Operation {
  readonly id: string;
  readonly method: string;
  readonly path: string;
}

/**
 * Describe every pair of operations that cannot be registered together. The
 * manual and the generated registries share these rules.
 */
export function findConflicts<O extends Operation>(
  operations: readonly O[],
  label: (operation: O) => string,
): string[] {
  return operations.flatMap((b, index) =>
    operations.slice(0, index).flatMap((a) => {
      const pair = `${label(a)} and ${label(b)}`;
      const urls = compare(a.path, b.path);
      return [
        ...(urls === 'same' && a.method === b.method
          ? [`${pair} both handle ${a.method} on the same URL.`]
          : []),
        ...(a.id === b.id ? [`${pair} both use the ID ${a.id}.`] : []),
        ...(urls === 'ambiguous'
          ? [`${pair} match the same URLs and neither is more specific.`]
          : []),
      ];
    }),
  );
}

/** A static segment is more specific than a parameter in the same position. */
function compare(a: string, b: string): 'same' | 'ambiguous' | undefined {
  const left = a.split('/');
  const right = b.split('/');
  if (left.length !== right.length) return undefined;
  let leftWins = false;
  let rightWins = false;
  for (const [i, segment] of left.entries()) {
    const other = right[i];
    if (segment.startsWith(':')) rightWins ||= !other.startsWith(':');
    else if (other.startsWith(':')) leftWins = true;
    else if (segment !== other) return undefined;
  }
  if (leftWins && rightWins) return 'ambiguous';
  return leftWins || rightWins ? undefined : 'same';
}
