import Link from "next/link";
import type { SectorStat } from "@/lib/rotation";

/** Relative-rotation style map: x = share change over 30d, y = share change over 7d (percentage points). */
export function RotationMap({ sectors }: { sectors: SectorStat[] }) {
  const W = 760, H = 440, P = 46;
  // Square-root axes spread the many small moves while keeping sign and order.
  const t = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
  const maxX = Math.max(0.3, ...sectors.map((s) => Math.abs(t(s.dShare30)))) * 1.15;
  const maxY = Math.max(0.3, ...sectors.map((s) => Math.abs(t(s.dShare7)))) * 1.15;
  const x = (v: number) => P + ((t(v) + maxX) / (2 * maxX)) * (W - 2 * P);
  const y = (v: number) => H - P - ((t(v) + maxY) / (2 * maxY)) * (H - 2 * P);
  // Greedy label placement: skip a label that would overlap one already placed (the bubble keeps its tooltip).
  const placed: Array<{ x: number; y: number; w: number }> = [];
  const showLabel = new Set<string>();
  for (const s of [...sectors].sort((a, b) => b.share - a.share)) {
    const lx = x(s.dShare30), ly = y(s.dShare7) - 7 - 26 * Math.sqrt(s.share / Math.max(...sectors.map((q) => q.share))) - 6, w = s.def.name.length * 7 + 8;
    if (placed.every((p) => Math.abs(p.x - lx) > (p.w + w) / 2 || Math.abs(p.y - ly) > 15)) { placed.push({ x: lx, y: ly, w }); showLabel.add(s.def.id); }
  }
  const maxShare = Math.max(...sectors.map((s) => s.share));
  const r = (share: number) => 7 + 26 * Math.sqrt(share / maxShare);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rmap" role="img" aria-label="Rotation map of Solana narratives">
      <rect x={x(0)} y={P} width={W - P - x(0)} height={y(0) - P} fill="rgba(92,206,20,.06)" />
      <rect x={P} y={y(0)} width={x(0) - P} height={H - P - y(0)} fill="rgba(240,97,109,.06)" />
      <line x1={P} x2={W - P} y1={y(0)} y2={y(0)} stroke="rgba(223,229,236,.18)" />
      <line y1={P} y2={H - P} x1={x(0)} x2={x(0)} stroke="rgba(223,229,236,.18)" />
      <text x={W - P - 6} y={P + 18} textAnchor="end" className="q">LEADING</text>
      <text x={P + 6} y={P + 18} className="q">EMERGING</text>
      <text x={P + 6} y={H - P - 8} className="q">LAGGING</text>
      <text x={W - P - 6} y={H - P - 8} textAnchor="end" className="q">FADING</text>
      <text x={W / 2} y={H - 10} textAnchor="middle" className="ax">share change, 30 days (pp, √ scale) →</text>
      <text x={14} y={H / 2} textAnchor="middle" className="ax" transform={`rotate(-90 14 ${H / 2})`}>share change, 7 days (pp, √ scale) →</text>
      {[...sectors].sort((a, b) => b.share - a.share).map((s) => (
        <Link key={s.def.id} href={`/sector/${s.def.id}`}>
          <g className="dot">
            <title>{`${s.def.name}: ${s.share.toFixed(2)}% share, 7d ${s.dShare7.toFixed(2)} pp, 30d ${s.dShare30.toFixed(2)} pp`}</title>
            <circle cx={x(s.dShare30)} cy={y(s.dShare7)} r={r(s.share)} fill={s.def.color} fillOpacity={0.28} stroke={s.def.color} strokeWidth={2} />
            {showLabel.has(s.def.id) && <text x={x(s.dShare30)} y={y(s.dShare7) - r(s.share) - 6} textAnchor="middle" className="lbl">{s.def.name}</text>}
          </g>
        </Link>
      ))}
    </svg>
  );
}
