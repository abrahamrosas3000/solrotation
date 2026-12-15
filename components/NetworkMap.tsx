import Link from "next/link";
import type { SectorStat } from "@/lib/rotation";

/** Deterministic pseudo-random in [0,1) from a string, so the map is stable between renders. */
function rand(seed: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

/**
 * Network view: Solana at the centre, one hub per narrative, every tracked coin as a dot
 * orbiting its narrative. Hub distance = how much share it gained this week (closer = gaining),
 * hub size = current share, dot size = coin market cap.
 */
export function NetworkMap({ sectors }: { sectors: SectorStat[] }) {
  const W = 1000, H = 720, cx = W / 2, cy = H / 2;
  const maxShare = Math.max(...sectors.map((s) => s.share));
  const maxD = Math.max(0.05, ...sectors.map((s) => Math.abs(s.dShare7)));
  const maxCap = Math.max(...sectors.flatMap((s) => s.coins.map((c) => c.marketCap)), 1);
  const hubs = sectors.map((s, i) => {
    const a = (i / sectors.length) * Math.PI * 2 - Math.PI / 2 + rand(s.def.id, 1) * 0.25;
    // Gainers pulled inward, losers pushed out.
    const dist = 215 - (s.dShare7 / maxD) * 85;
    const x = cx + Math.cos(a) * dist * 1.25, y = cy + Math.sin(a) * dist;
    return { s, a, x, y, r: 5 + 20 * Math.sqrt(s.share / maxShare) };
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="net" role="img" aria-label="Network of Solana narratives and their coins">
      {hubs.map(({ s, x, y }) => (
        <g key={`c-${s.def.id}`} className="cloud">
          {s.coins.slice(0, 160).map((c, j) => {
            const ang = rand(c.id, 2) * Math.PI * 2;
            const rad = 14 + Math.sqrt(rand(c.id, 3)) * (34 + Math.sqrt(s.coins.length) * 5);
            const dx = x + Math.cos(ang) * rad, dy = y + Math.sin(ang) * rad;
            const r = 0.9 + 3.2 * Math.pow(c.marketCap / maxCap, 0.28);
            return (
              <g key={c.id + j}>
                {j < 12 && <line x1={x} y1={y} x2={dx} y2={dy} className="thin" />}
                <circle cx={dx} cy={dy} r={r} className={c.ch7 >= 0 ? "coin" : "coin dn"}>
                  <title>{`${c.name} (${c.symbol.toUpperCase()}) · 7d ${c.ch7.toFixed(1)}%`}</title>
                </circle>
              </g>
            );
          })}
        </g>
      ))}
      {hubs.map(({ s, x, y }) => <line key={`l-${s.def.id}`} x1={cx} y1={cy} x2={x} y2={y} className="spoke" />)}
      <circle cx={cx} cy={cy} r={6} className="core" />
      <text x={cx + 10} y={cy - 10} className="nlbl">SOLANA</text>
      {hubs.map(({ s, x, y, r, a }) => {
        const right = Math.cos(a) >= 0;
        return (
          <Link key={`h-${s.def.id}`} href={`/sector/${s.def.id}`}>
            <g className="hub">
              <title>{`${s.def.name}: ${s.share.toFixed(2)}% share · 7d ${s.dShare7 >= 0 ? "+" : ""}${s.dShare7.toFixed(2)} pp`}</title>
              <circle cx={x} cy={y} r={r} className={s.dShare7 >= 0 ? "hubc" : "hubc out"} />
              <text x={x + (right ? r + 8 : -r - 8)} y={y + 4} textAnchor={right ? "start" : "end"} className="nlbl">
                {s.def.name}
                <tspan className={s.dShare7 >= 0 ? "pv up" : "pv down"}> {s.dShare7 >= 0 ? "+" : ""}{s.dShare7.toFixed(2)}</tspan>
              </text>
            </g>
          </Link>
        );
      })}
    </svg>
  );
}
