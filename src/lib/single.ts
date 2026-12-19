// One shared instance per server process (Next can load a module more than once).
export function single<T>(key: string, make: () => T): T {
  const g = globalThis as unknown as Record<string, T>;
  const k = '__zz_' + key;
  if (!g[k]) g[k] = make();
  return g[k];
}
