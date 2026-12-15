import Link from "next/link";
import { notFound } from "next/navigation";
import { StampButton } from "@/components/StampButton";
import { pp } from "@/lib/format";
import { memoFor } from "@/lib/report";
import { getReport, listReports, stamps } from "@/lib/store";
import { todayReport } from "@/lib/today";

export const dynamic = "force-dynamic";

export default async function ReportPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const rep = date === today ? await todayReport() : getReport(date);
  if (!rep) notFound();
  const st = stamps(date);
  const others = listReports(10).filter((r) => r.date !== date);
  const base = (process.env.PUBLIC_WEB_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
  const tweet = `${rep.headline}\n\nSolana narrative rotation, ${rep.date}. Data by @coingecko API.\n${base}/report/${rep.date}`;
  return (
    <main>
      <Link href="/" className="back">← Dashboard</Link>
      <article className="note-hero">
        <div className="label">Daily rotation report · {rep.date} UTC</div>
        <h1 style={{ marginTop: 10 }}>{rep.headline}</h1>
        {rep.paragraphs.map((p, i) => (
          <p key={i} className={i === 0 ? "note-summary" : ""} style={i ? { color: "#cdd2de" } : undefined}>{p}</p>
        ))}
        <div className="chartbars">
          {[...rep.rows].sort((a, b) => b.dShare7 - a.dShare7).map((r) => (
            <div key={r.id} className="cb">
              <span className="cbl">{r.name}</span>
              <span className="cbt">
                <i className={r.dShare7 >= 0 ? "pos" : "neg"} style={{ width: `${Math.min(50, (Math.abs(r.dShare7) / Math.max(...rep.rows.map((x) => Math.abs(x.dShare7)), 0.01)) * 50)}%` }} />
              </span>
              <span className={r.dShare7 >= 0 ? "up" : "down"}>{pp(r.dShare7)}</span>
            </div>
          ))}
        </div>
        <div className="note-actions">
          <a className="btn" href={`https://x.com/intent/post?text=${encodeURIComponent(tweet)}`} target="_blank" rel="noreferrer">Share on X</a>
          <StampButton date={rep.date} memo={memoFor(rep)} />
        </div>
      </article>

      <details className="more" open={st.length > 0}>
        <summary><span>Proof on Solana<span className="muted">{st.length ? `stamped ${st.length} time(s)` : "not stamped yet"}</span></span></summary>
        <div className="inner">
          <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
            The report is frozen for the day and hashed. Anyone with a Solana wallet can stamp it: the wallet signs a Memo-program transaction containing the hash and a one-line summary, so the day&apos;s reading is preserved on Solana.
          </p>
          <p className="mono hash" style={{ fontSize: 12 }}>{memoFor(rep)}</p>
          {st.map((s) => (
            <p key={s.signature} style={{ fontSize: 14 }}>
              <a href={`https://explorer.solana.com/tx/${s.signature}`} target="_blank" rel="noreferrer">{s.signature.slice(0, 20)}… ↗</a>{" "}
              <span className="muted">signed by {s.signer.slice(0, 4)}…{s.signer.slice(-4)}</span>
            </p>
          ))}
        </div>
      </details>

      <details className="more">
        <summary><span>Data behind this report<span className="muted">{rep.endpoints.length} CoinGecko calls</span></span></summary>
        <div className="inner">
          <table className="facts">
            <thead><tr><th>Narrative</th><th>Share</th><th>7d share</th><th>30d share</th><th>7d mcap</th><th>Phase</th></tr></thead>
            <tbody>
              {rep.rows.map((r) => (
                <tr key={r.id}><td>{r.name}</td><td>{r.share.toFixed(2)}%</td><td>{pp(r.dShare7)}</td><td>{pp(r.dShare30)}</td><td>{r.ch7.toFixed(2)}%</td><td>{r.quadrant}</td></tr>
              ))}
            </tbody>
          </table>
          <ul className="muted mono" style={{ fontSize: 12, wordBreak: "break-all" }}>
            {rep.endpoints.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </div>
      </details>

      {others.length > 0 && (
        <section className="section">
          <div className="section-head"><span className="label">Archive</span><h2>Earlier reports</h2></div>
          <ul className="feed">
            {others.map((o) => (
              <li key={o.date}><Link href={`/report/${o.date}`} className="card"><span className="avatar">{o.date.slice(5)}</span><span className="head">{o.headline}</span><span /></Link></li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
