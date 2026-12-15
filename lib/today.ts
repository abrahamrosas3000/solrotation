import { getRotation } from "./rotation";
import { buildReport, type Report } from "./report";
import { getReport, saveReport, saveSnapshot } from "./store";

/**
 * Today's report is written once per UTC day from live data and then frozen,
 * so its hash (and any Solana stamp of it) stays valid.
 */
export async function todayReport(): Promise<Report> {
  const date = new Date().toISOString().slice(0, 10);
  const existing = getReport(date);
  if (existing) return existing;
  const rot = await getRotation();
  const rep = buildReport(rot);
  saveReport(rep);
  saveSnapshot(date, rot.sectors.map((s) => ({ sector: s.def.id, share: s.share, marketCap: s.marketCap })));
  return rep;
}
