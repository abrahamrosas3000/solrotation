import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Report } from "./report";

const g = globalThis as unknown as { __srdb?: DatabaseSync };
function db(): DatabaseSync {
  if (g.__srdb) return g.__srdb;
  const path = resolve(process.env.DB_PATH || "data/solrotation.db");
  mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec(`CREATE TABLE IF NOT EXISTS reports (date TEXT PRIMARY KEY, json TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS stamps (date TEXT NOT NULL, signature TEXT PRIMARY KEY, signer TEXT, created_at TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS snapshots (date TEXT NOT NULL, sector TEXT NOT NULL, share REAL, market_cap REAL, PRIMARY KEY (date, sector));`);
  g.__srdb = d;
  return d;
}

export function saveReport(r: Report) {
  db().prepare(`INSERT OR REPLACE INTO reports (date, json) VALUES (?, ?)`).run(r.date, JSON.stringify(r));
}
export function getReport(date: string): Report | undefined {
  const row = db().prepare(`SELECT json FROM reports WHERE date = ?`).get(date) as { json: string } | undefined;
  return row ? (JSON.parse(row.json) as Report) : undefined;
}
export function listReports(limit = 30): Array<{ date: string; headline: string }> {
  return (db().prepare(`SELECT json FROM reports ORDER BY date DESC LIMIT ?`).all(limit) as Array<{ json: string }>).map((r) => {
    const j = JSON.parse(r.json) as Report;
    return { date: j.date, headline: j.headline };
  });
}
export function addStamp(date: string, signature: string, signer: string) {
  db().prepare(`INSERT OR IGNORE INTO stamps (date, signature, signer, created_at) VALUES (?, ?, ?, ?)`).run(date, signature, signer, new Date().toISOString());
}
export function stamps(date: string): Array<{ signature: string; signer: string }> {
  return db().prepare(`SELECT signature, signer FROM stamps WHERE date = ? ORDER BY created_at`).all(date) as Array<{ signature: string; signer: string }>;
}
export function saveSnapshot(date: string, rows: Array<{ sector: string; share: number; marketCap: number }>) {
  const st = db().prepare(`INSERT OR REPLACE INTO snapshots (date, sector, share, market_cap) VALUES (?, ?, ?, ?)`);
  for (const r of rows) st.run(date, r.sector, r.share, r.marketCap);
}
