// A small in-memory limit for public form posts: at most `max` per `windowMs` for each key (such as an address).
// It protects a single server; behind several servers or a proxy, add limits at the proxy as well.
const hits = new Map<string, number[]>();

export function tooMany(key: string, max = 8, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter(t => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return true; }
  hits.set(key, [...recent, now]);
  if (hits.size > 5000) for (const [k, list] of hits) if (!list.some(t => now - t < windowMs)) hits.delete(k);
  return false;
}
