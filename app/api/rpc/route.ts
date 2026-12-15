import { NextResponse } from "next/server";

export const runtime = "nodejs";

const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const ALLOWED = new Set(["getLatestBlockhash", "sendTransaction", "getSignatureStatuses", "getBlockHeight", "getTransaction", "isBlockhashValid"]);

/** Narrow Solana RPC proxy for the stamp flow (browsers are often refused by the public endpoint). */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { method?: string } | Array<{ method?: string }> | null;
  const calls = Array.isArray(body) ? body : body ? [body] : [];
  if (!calls.length || calls.length > 5 || calls.some((c) => !c?.method || !ALLOWED.has(c.method))) {
    return NextResponse.json({ error: "method not allowed" }, { status: 400 });
  }
  const res = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return new NextResponse(await res.text(), { status: res.status, headers: { "content-type": "application/json" } });
}
