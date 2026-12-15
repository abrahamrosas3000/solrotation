import { NextResponse } from "next/server";
import { memoFor } from "@/lib/report";
import { addStamp, getReport } from "@/lib/store";

export const runtime = "nodejs";
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";

/** Records a stamp only after checking on Solana that the transaction carries this report's memo. */
export async function POST(req: Request) {
  const { date, signature } = (await req.json().catch(() => ({}))) as { date?: string; signature?: string };
  if (!date || !signature || !/^[1-9A-HJ-NP-Za-km-z]{60,100}$/.test(signature)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const rep = getReport(date);
  if (!rep) return NextResponse.json({ error: "unknown report" }, { status: 404 });
  const wanted = memoFor(rep);
  for (let i = 0; i < 6; i++) {
    const r = await fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: [signature, { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 }] }),
    });
    const j = (await r.json()) as { result?: { meta?: { err: unknown; logMessages?: string[] }; transaction?: { message?: { accountKeys?: Array<{ pubkey: string; signer: boolean }> } } } };
    const tx = j.result;
    if (tx) {
      if (tx.meta?.err) return NextResponse.json({ error: "transaction failed" }, { status: 400 });
      if (!(tx.meta?.logMessages ?? []).some((l) => l.includes(wanted))) return NextResponse.json({ error: "memo does not match this report" }, { status: 400 });
      const signer = tx.transaction?.message?.accountKeys?.find((k) => k.signer)?.pubkey ?? "unknown";
      addStamp(date, signature, signer);
      return NextResponse.json({ ok: true });
    }
    await new Promise((res) => setTimeout(res, 1500));
  }
  return NextResponse.json({ error: "transaction not found yet, try again" }, { status: 404 });
}
