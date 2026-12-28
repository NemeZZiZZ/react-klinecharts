/**
 * Shallow per-key equality of two plain option objects. Used to bail state
 * updates out when a re-read returned an equal-but-fresh object.
 */
export function shallowEqualObjects(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null
  ) {
    return false;
  }
  const keysA = Object.keys(a as object);
  const keysB = Object.keys(b as object);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => {
    const recordA = a as Record<string, unknown>;
    const recordB = b as Record<string, unknown>;
    return recordA[key] === recordB[key];
  });
}

/**
 * Element-wise shallow equality of two arrays of plain option objects.
 */
export function shallowEqualObjectArrays(
  a: readonly unknown[],
  b: readonly unknown[]
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((item, index) => shallowEqualObjects(item, b[index]));
}
