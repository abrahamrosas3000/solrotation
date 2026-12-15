import Link from "next/link";
import { notFound } from "next/navigation";
import { pct, pp, usd } from "@/lib/format";
import { getRotation } from "@/lib/rotation";
import { sectorById } from "@/lib/sectors";

export const dynamic = "force-dynamic";

export default async function SectorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const def = sectorById(id);
  if (!def) notFound();
  const rot = await getRotation();
  const s = rot.sectors.find((x) => x.def.id === id);
  if (!s) notFound();
  const up = s.movers7.filter((m) => m.deltaUsd > 0);
  const down = s.movers7.filter((m) => m.deltaUsd < 0);
  return (
    <main>
      <Link href="/" className="back">← All narratives</Link>
      <article className="note-hero">
        <div className="label" style={{ color: def.color }}>Solana narrative · {s.quadrant}</div>
        <h1 style={{ marginTop: 10 }}>{def.name} holds {s.share.toFixed(2)}% of Solana narrative value</h1>
        <p className="note-summary">
          {pp(s.dShare7)} of share over 7 days and {pp(s.dShare30)} over 30. Its {s.count} Solana coins are worth {usd(s.marketCap)} ({pct(s.ch7)} in 7d, {pct(s.ch30)} in 30d)
          {rot.sol ? `, against SOL at ${pct(rot.sol.ch7)} in 7d` : ""}.
        </p>
        <div className="stats" style={{ marginTop: 10 }}>
          <div><b>{s.share7.toFixed(2)}%</b><span>share 7 days ago</span></div>
          <div><b>{s.share30.toFixed(2)}%</b><span>share 30 days ago</span></div>
          <div><b>{usd(s.volume)}</b><span>24h volume</span></div>
          <div><b>{pct(s.ch24)}</b><span>market cap, 24h</span></div>
        </div>
        {(up.length > 0 || down.length > 0) && (
          <ul className="bullets" style={{ marginTop: 20 }}>
            {up.length > 0 && <li>Biggest 7d gains in value: {up.map((m) => `${m.coin.symbol} ${usd(m.deltaUsd)}`).join(", ")}.</li>}
            {down.length > 0 && <li>Biggest 7d losses in value: {down.map((m) => `${m.coin.symbol} ${usd(m.deltaUsd)}`).join(", ")}.</li>}
          </ul>
        )}
      </article>

      <section className="section">
        <div className="section-head"><span className="label">Coins</span><h2>Solana coins in {def.name}</h2></div>
        <div className="panel" style={{ overflowX: "auto" }}>
          <table className="board">
            <thead><tr><th>Coin</th><th>Market cap</th><th>Weight</th><th>24h</th><th>7d</th><th>30d</th><th>Volume 24h</th></tr></thead>
            <tbody>
              {s.coins.slice(0, 40).map((c) => (
                <tr key={c.id}>
                  <td>
                    <a href={`https://www.coingecko.com/en/coins/${c.id}`} target="_blank" rel="noreferrer" className="sname">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {c.image && <img src={c.image} alt="" width={20} height={20} style={{ borderRadius: 999 }} />}
                      {c.symbol} <span className="muted">{c.name}</span>
                    </a>
                  </td>
                  <td>{usd(c.marketCap)}</td>
                  <td>{((c.marketCap / s.marketCap) * 100).toFixed(1)}%</td>
                  <td className={c.ch24 >= 0 ? "up" : "down"}>{pct(c.ch24)}</td>
                  <td className={c.ch7 >= 0 ? "up" : "down"}>{pct(c.ch7)}</td>
                  <td className={c.ch30 >= 0 ? "up" : "down"}>{pct(c.ch30)}</td>
                  <td>{usd(c.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted note">
            Source: <code>/coins/markets?category={def.category}</code> intersected with <code>/coins/markets?category=solana-ecosystem</code>. Data by CoinGecko API.
          </p>
        </div>
      </section>
    </main>
  );
}
