import Link from "next/link";
import { RotationMap } from "@/components/RotationMap";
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
        <div>
          <div className="label">Solana narratives · CoinGecko data · updated every 10 min</div>
          <h1>
            Where is Solana&apos;s
            <br />
            <span className="grad">money rotating?</span>
          </h1>
          <p className="lead">
            Market cap gets the headlines. Share tells you where money is moving: which Solana narratives are taking a bigger slice, and which are being sold to pay for it.
          </p>
          <Link href={`/report/${rep.date}`} className="headline-card">
            <span className="label">Today&apos;s report · {rep.date}</span>
            <b>{rep.headline}</b>
            <span className="muted">Read it, share it, stamp it on Solana →</span>
          </Link>
        </div>
        <div className="hero-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" />
        </div>
      </section>

      <div className="stats">
        <div>
          <b>{rot.sectors.length}</b>
          <span>Solana narratives tracked</span>
        </div>
        <div>
          <b>{usd(rot.totalMarketCap)}</b>
          <span>combined market cap</span>
        </div>
        <div>
          <b className={lead.dShare7 >= 0 ? "" : "down"}>{lead.def.name}</b>
          <span>biggest 7d share gain ({pp(lead.dShare7)})</span>
        </div>
        <div>
          <b className="down">{lag.def.name}</b>
          <span>biggest 7d share loss ({pp(lag.dShare7)})</span>
        </div>
      </div>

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
