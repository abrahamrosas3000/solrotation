import { createHash } from "node:crypto";
import type { Rotation, SectorStat } from "./rotation";
import { pct, pp, usd } from "./format";

export interface Report {
  date: string; // YYYY-MM-DD (UTC)
  createdAt: string;
  headline: string;
  paragraphs: string[];
  /** Compact table the text was written from */
  rows: Array<{ id: string; name: string; share: number; dShare7: number; dShare30: number; ch7: number; quadrant: string }>;
  sol: Rotation["sol"];
  endpoints: string[];
  hash: string;
}

const top = (xs: SectorStat[], n: number) => xs.slice(0, n);

/** Deterministic daily note: every figure comes from the rotation table. */
export function buildReport(r: Rotation): Report {
  const byShare7 = [...r.sectors].sort((a, b) => b.dShare7 - a.dShare7);
  const gainers = byShare7.filter((s) => s.dShare7 > 0.05);
  const losers = [...byShare7].reverse().filter((s) => s.dShare7 < -0.05);
  const lead = gainers[0];
  const lag = losers[0];
  const date = r.at.slice(0, 10);

  const headline =
    lead && lag
      ? `Solana money rotated into ${lead.def.name} (${pp(lead.dShare7)}) and out of ${lag.def.name} (${pp(lag.dShare7)}) this week`
      : lead
        ? `${lead.def.name} is gaining share of Solana's narratives (${pp(lead.dShare7)} in 7d)`
        : `No Solana narrative gained meaningful share this week`;

  const p: string[] = [];
  if (r.sol) {
    p.push(
      `Backdrop: SOL is ${pct(r.sol.ch7)} over 7 days and ${pct(r.sol.ch30)} over 30. The ${r.sectors.length} tracked narratives are worth ${usd(r.totalMarketCap)} together. Share is each narrative's slice of that total, so it shows rotation even when everything moves together.`,
    );
  }
  if (lead) {
    const m = lead.movers7.filter((x) => x.deltaUsd > 0).slice(0, 2);
    p.push(
      `${lead.def.name} now holds ${lead.share.toFixed(2)}% of tracked Solana narrative value, up from ${lead.share7.toFixed(2)}% a week ago; its market cap moved ${pct(lead.ch7)}.` +
        (m.length ? ` Most of the gain came from ${m.map((x) => `${x.coin.symbol} (${usd(x.deltaUsd)})`).join(" and ")}.` : ""),
    );
  }
  if (gainers.length > 1) p.push(`Also gaining share: ${top(gainers.slice(1), 3).map((s) => `${s.def.name} ${pp(s.dShare7)}`).join(", ")}.`);
  if (lag) {
    const m = lag.movers7.filter((x) => x.deltaUsd < 0).slice(0, 2);
    p.push(
      `${lag.def.name} lost the most share: ${lag.share7.toFixed(2)}% to ${lag.share.toFixed(2)}%, with market cap ${pct(lag.ch7)}.` +
        (m.length ? ` The biggest drags were ${m.map((x) => `${x.coin.symbol} (${usd(x.deltaUsd)})`).join(" and ")}.` : ""),
    );
  }
  const q = (name: string) => r.sectors.filter((s) => s.quadrant === name).map((s) => s.def.name);
  const leading = q("Leading"), emerging = q("Emerging"), fading = q("Fading");
  const quad: string[] = [];
  if (leading.length) quad.push(`leading on both 7d and 30d: ${leading.join(", ")}`);
  if (emerging.length) quad.push(`turning up after a weak month: ${emerging.join(", ")}`);
  if (fading.length) quad.push(`strong month but cooling this week: ${fading.join(", ")}`);
  if (quad.length) p.push(`On the rotation map, ${quad.join("; ")}.`);
  p.push(`Narratives overlap (a coin can be both AI and DeFi), and past values assume circulating supply was constant over the window.`);

  const rows = r.sectors.map((s) => ({
    id: s.def.id,
    name: s.def.name,
    share: +s.share.toFixed(3),
    dShare7: +s.dShare7.toFixed(3),
    dShare30: +s.dShare30.toFixed(3),
    ch7: +s.ch7.toFixed(2),
    quadrant: s.quadrant,
  }));
  const body = { date, headline, paragraphs: p, rows, sol: r.sol };
  const hash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  return { ...body, createdAt: r.at, endpoints: r.endpoints, hash };
}

/** Memo text written to Solana: the report's fingerprint plus a human-readable summary. */
export function memoFor(rep: Report): string {
  const g = [...rep.rows].sort((a, b) => b.dShare7 - a.dShare7);
  const fmt = (x: (typeof g)[number]) => `${x.name.replace(/\s+/g, "")}${x.dShare7 >= 0 ? "+" : ""}${x.dShare7.toFixed(2)}`;
  return `solrotation:v1:${rep.date}:${rep.hash}:up=${g.slice(0, 2).map(fmt).join(",")};down=${g.slice(-2).reverse().map(fmt).join(",")}`;
}
