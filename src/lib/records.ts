/** Builds a record with one entry per key, in the order of the keys. */
export function fromKeys<K extends string, V>(
  keys: readonly K[],
  value: (key: K) => V,
): Record<K, V> {
  // Object.fromEntries loses the key type; every key of `keys` is set, so the record is complete.
  return Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<
    K,
    V
  >;
}
