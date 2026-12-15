import { cg, endpointOf } from "./cg";
import { SECTORS, type SectorDef } from "./sectors";

interface MarketRow {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  market_cap: number | null;
  total_volume: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
}

export interface CoinStat {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  marketCap: number;
  volume: number;
  ch24: number;
  ch7: number;
  ch30: number;
}

export interface SectorStat {
  def: SectorDef;
  coins: CoinStat[];
  count: number;
  marketCap: number;
  volume: number;
  /** Sector market cap change, % */
  ch24: number;
  ch7: number;
  ch30: number;
  /** Share of tracked Solana narrative market cap, % */
  share: number;
  share24: number;
  share7: number;
  share30: number;
  /** Share change in percentage points */
  dShare24: number;
  dShare7: number;
  dShare30: number;
  quadrant: "Leading" | "Fading" | "Lagging" | "Emerging";
  /** Top contributors to the 7d market-cap change, in USD */
  movers7: Array<{ coin: CoinStat; deltaUsd: number }>;
}

export interface Rotation {
  at: string;
  totalMarketCap: number;
  totalVolume: number;
  sol: { price: number; ch24: number; ch7: number; ch30: number } | null;
  sectors: SectorStat[];
  endpoints: string[];
}

const PCT = "24h,7d,30d";
const pastValue = (now: number, chPct: number | null | undefined) => (chPct == null || chPct <= -100 ? now : now / (1 + chPct / 100));

function toCoin(r: MarketRow): CoinStat {
  return {
    id: r.id,
    symbol: r.symbol.toUpperCase(),
    name: r.name,
    image: r.image,
    marketCap: r.market_cap ?? 0,
    volume: r.total_volume ?? 0,
    ch24: r.price_change_percentage_24h_in_currency ?? 0,
    ch7: r.price_change_percentage_7d_in_currency ?? 0,
    ch30: r.price_change_percentage_30d_in_currency ?? 0,
  };
}

async function markets(category: string, pages: number): Promise<{ rows: MarketRow[]; endpoints: string[] }> {
  const rows: MarketRow[] = [];
  const endpoints: string[] = [];
  for (let page = 1; page <= pages; page++) {
    const params = { vs_currency: "usd", category, order: "market_cap_desc", per_page: 250, page, price_change_percentage: PCT };
    endpoints.push(endpointOf("/coins/markets", params));
    const batch = await cg<MarketRow[]>("/coins/markets", params);
    rows.push(...batch);
    if (batch.length < 250) break;
  }
  return { rows, endpoints };
}

const EXCLUDE_CATEGORIES = ["stablecoins", "tokenized-products", "bridged-tokens", "xstocks-ecosystem", "ondo-tokenized-assets", "tokenized-btc", "yield-bearing-stablecoins"];
/** SOL itself, and large assets native to other chains that only have a Solana deployment. */
const EXCLUDE = new Set(["solana", "wrapped-solana", "chainlink", "injective-protocol"]);

let memo: { at: number; value: Rotation } | undefined;

/**
 * Builds the rotation view: every narrative's Solana market cap now, 24h, 7d and 30d ago
 * (from each coin's price change; circulating supply is assumed constant over the window),
 * and its share of all tracked Solana narratives.
 */
export async function getRotation(): Promise<Rotation> {
  if (memo && Date.now() - memo.at < 10 * 60_000) return memo.value;
  const endpoints: string[] = [];
  const eco = await markets("solana-ecosystem", 4);
  endpoints.push(...eco.endpoints);
  const solanaIds = new Set(eco.rows.map((r) => r.id));
  // Not narratives: stablecoins, tokenized treasuries/stocks/gold and bridged assets that merely have a Solana deployment.
  const stableIds = new Set<string>();
  for (const cat of EXCLUDE_CATEGORIES) {
    const m = await markets(cat, cat === "stablecoins" ? 2 : 1);
    endpoints.push(...m.endpoints);
    for (const r of m.rows) stableIds.add(r.id);
  }
  const solRow = eco.rows.find((r) => r.id === "solana");

  const perSector = await Promise.all(
    SECTORS.map(async (def) => {
      const m = await markets(def.category, def.category === "solana-meme-coins" || def.category === "pump-fun" ? 2 : 1);
      endpoints.push(...m.endpoints);
      const coins = m.rows
        .filter((r) => solanaIds.has(r.id) && !stableIds.has(r.id) && !EXCLUDE.has(r.id) && (r.market_cap ?? 0) > 0)
        .map(toCoin);
      return { def, coins };
    }),
  );

  // Denominator: the union of coins in any tracked narrative (each coin counted once).
  const union = new Map<string, CoinStat>();
  for (const s of perSector) for (const c of s.coins) union.set(c.id, c);
  const all = [...union.values()];
  const total = { now: 0, d1: 0, d7: 0, d30: 0, vol: 0 };
  for (const c of all) {
    total.now += c.marketCap;
    total.d1 += pastValue(c.marketCap, c.ch24);
    total.d7 += pastValue(c.marketCap, c.ch7);
    total.d30 += pastValue(c.marketCap, c.ch30);
    total.vol += c.volume;
  }

  const sectors: SectorStat[] = perSector
    .filter((s) => s.coins.length >= 3)
    .map(({ def, coins }) => {
      let now = 0, d1 = 0, d7 = 0, d30 = 0, vol = 0;
      const movers7: SectorStat["movers7"] = [];
      for (const c of coins) {
        const p7 = pastValue(c.marketCap, c.ch7);
        now += c.marketCap;
        d1 += pastValue(c.marketCap, c.ch24);
        d7 += p7;
        d30 += pastValue(c.marketCap, c.ch30);
        vol += c.volume;
        movers7.push({ coin: c, deltaUsd: c.marketCap - p7 });
      }
      const share = (now / total.now) * 100;
      const share24 = (d1 / total.d1) * 100;
      const share7 = (d7 / total.d7) * 100;
      const share30 = (d30 / total.d30) * 100;
      const dShare7 = share - share7;
      const dShare30 = share - share30;
      const quadrant = dShare30 >= 0 ? (dShare7 >= 0 ? "Leading" : "Fading") : dShare7 >= 0 ? "Emerging" : "Lagging";
      movers7.sort((a, b) => Math.abs(b.deltaUsd) - Math.abs(a.deltaUsd));
      return {
        def,
        coins: coins.sort((a, b) => b.marketCap - a.marketCap),
        count: coins.length,
        marketCap: now,
        volume: vol,
        ch24: (now / d1 - 1) * 100,
        ch7: (now / d7 - 1) * 100,
        ch30: (now / d30 - 1) * 100,
        share,
        share24,
        share7,
        share30,
        dShare24: share - share24,
        dShare7,
        dShare30,
        quadrant,
        movers7: movers7.slice(0, 5),
      } satisfies SectorStat;
    })
    .sort((a, b) => b.dShare7 - a.dShare7);

  const value: Rotation = {
    at: new Date().toISOString(),
    totalMarketCap: total.now,
    totalVolume: total.vol,
    sol: solRow
      ? {
          price: (solRow as unknown as { current_price: number }).current_price,
          ch24: solRow.price_change_percentage_24h_in_currency ?? 0,
          ch7: solRow.price_change_percentage_7d_in_currency ?? 0,
          ch30: solRow.price_change_percentage_30d_in_currency ?? 0,
        }
      : null,
    sectors,
    endpoints: [...new Set(endpoints)],
  };
  memo = { at: Date.now(), value };
  return value;
}
