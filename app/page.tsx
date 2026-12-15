import Link from "next/link";
import { RotationMap } from "@/components/RotationMap";
import { NetworkCanvas } from "@/components/NetworkCanvas";
import { pct, pp, usd } from "@/lib/format";
import { getRotation } from "@/lib/rotation";
import { todayReport } from "@/lib/today";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [rot, rep] = await Promise.all([getRotation(), todayReport()]);
  const maxShare = Math.max(...rot.sectors.map((s) => s.share));
  const lead = rot.sectors[0];
  const lag = rot.sectors[rot.sectors.length - 1];
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="label">Solana narratives · CoinGecko data · live</div>
          <h1>Where is Solana&apos;s money rotating?</h1>
          <p className="lead">Every dot is a Solana token. Every hub is a narrative. Gainers of share this week are filled and pulled toward the core; losers are hollow and drift out.</p>
        </div>
        <NetworkCanvas hubs={rot.sectors.map((s) => ({ id: s.def.id, name: s.def.name, share: s.share, d7: s.dShare7, coins: s.coins.slice(0, 160).map((c) => ({ id: c.id, sym: c.symbol, cap: c.marketCap, up: c.ch7 >= 0 })) }))} />
        <p className="hint">Drag to rotate · click a narrative · filled = gaining share, hollow = losing</p>
        <div className="pills">
          <span className="pill"><span>Narratives</span><b>{rot.sectors.length}</b></span>
          <span className="pill"><span>Tokens</span><b>{new Set(rot.sectors.flatMap((s) => s.coins.map((c) => c.id))).size.toLocaleString("en-US")}</b></span>
          <span className="pill"><span>Value</span><b>{usd(rot.totalMarketCap)}</b></span>
          <span className="pill"><span>In</span><b className="up">{lead.def.name} {pp(lead.dShare7)}</b></span>
          <span className="pill"><span>Out</span><b className="down">{lag.def.name} {pp(lag.dShare7)}</b></span>
        </div>
        <Link href={`/report/${rep.date}`} className="headline-card">
          <span className="label">Today&apos;s report · {rep.date}</span>
          <b>{rep.headline}</b>
          <span className="go">Read →</span>
        </Link>
      </section>

      <section className="section">
        <div className="section-head">
          <span className="label">Rotation map</span>
          <h2>Who is gaining share, and is it new?</h2>
          <span className="sub">Right = gained share over 30 days. Up = gained share this week. Bubble size = current share. Click a bubble.</span>
        </div>
        <div className="panel">
          <RotationMap sectors={rot.sectors} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <span className="label">Leaderboard</span>
          <h2>Share of Solana narrative value</h2>
        </div>
        <div className="panel" style={{ overflowX: "auto" }}>
          <table className="board">
            <thead>
              <tr>
                <th>Narrative</th>
                <th>Share</th>
                <th>7d share</th>
                <th>30d share</th>
                <th>Market cap</th>
                <th>7d</th>
                <th>Phase</th>
              </tr>
            </thead>
            <tbody>
              {rot.sectors.map((s) => (
                <tr key={s.def.id}>
                  <td>
                    <Link href={`/sector/${s.def.id}`} className="sname">
                      <span className="sw" style={{ background: s.def.color }} />
                      {s.def.name}
                      <span className="muted"> · {s.count}</span>
                    </Link>
                  </td>
                  <td className="sharecell">
                    <span className="bar"><i style={{ width: `${(s.share / maxShare) * 100}%`, background: s.def.color }} /></span>
                    {s.share.toFixed(2)}%
                  </td>
                  <td className={s.dShare7 >= 0 ? "up" : "down"}>{pp(s.dShare7)}</td>
                  <td className={s.dShare30 >= 0 ? "up" : "down"}>{pp(s.dShare30)}</td>
                  <td>{usd(s.marketCap)}</td>
                  <td className={s.ch7 >= 0 ? "up" : "down"}>{pct(s.ch7)}</td>
                  <td><span className={`tag ${s.quadrant.toLowerCase()}`}>{s.quadrant}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted note">
            Each narrative is a CoinGecko category intersected with the Solana Ecosystem category (SOL, stablecoins, tokenized treasuries/stocks/gold and bridged assets excluded). Share = narrative market cap ÷ the combined market cap of all tracked narratives, each coin counted once. Past values come from each coin&apos;s 7d and 30d price change, assuming constant supply.
          </p>
        </div>
      </section>
    </main>
  );
}
