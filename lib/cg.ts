// Minimal CoinGecko Pro client: key in a header (never in URLs), retries, in-memory cache.
const BASE = process.env.COINGECKO_BASE_URL || "https://pro-api.coingecko.com/api/v3";
const TTL_MS = 10 * 60_000;
const cache = new Map<string, { at: number; data: unknown }>();

export function endpointOf(path: string, params: Record<string, string | number> = {}): string {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  return `${path}${q ? `?${q}` : ""}`;
}

export async function cg<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const ep = endpointOf(path, params);
  const hit = cache.get(ep);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T;
  const key = process.env.COINGECKO_API_KEY;
  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers["x-cg-pro-api-key"] = key;
  let last: unknown;
  for (let i = 0; i < 4; i++) {
    const res = await fetch(`${BASE}${ep}`, { headers, cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as T;
      cache.set(ep, { at: Date.now(), data });
      return data;
    }
    last = new Error(`CoinGecko ${res.status} on ${path}`);
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, 800 * 2 ** i));
  }
  throw last;
}
