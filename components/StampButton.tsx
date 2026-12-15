"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { Buffer } from "buffer";
import { useRouter } from "next/navigation";
import { useState } from "react";

const MEMO = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

/** The connected wallet signs a Memo transaction with the report's hash (~0.000005 SOL). */
export function StampButton({ date, memo }: { date: string; memo: string }) {
  const { publicKey, sendTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const router = useRouter();
  const [state, setState] = useState<{ busy?: boolean; msg?: string; ok?: boolean }>({});

  async function stamp() {
    if (!publicKey) return setVisible(true);
    setState({ busy: true, msg: "Waiting for your wallet…" });
    try {
      const connection = new Connection(`${window.location.origin}/api/rpc`, "confirmed");
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
      const tx = new Transaction({ feePayer: publicKey, blockhash, lastValidBlockHeight }).add(
        new TransactionInstruction({ programId: MEMO, keys: [{ pubkey: publicKey, isSigner: true, isWritable: false }], data: Buffer.from(memo, "utf8") }),
      );
      const signature = await sendTransaction(tx, connection);
      setState({ busy: true, msg: "Confirming on Solana…" });
      await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
      const r = await fetch("/api/stamp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date, signature }) });
      const d = (await r.json()) as { ok?: boolean; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error ?? `HTTP ${r.status}`);
      setState({ ok: true, msg: "Stamped on Solana." });
      router.refresh();
    } catch (e) {
      setState({ msg: e instanceof Error ? e.message : String(e) });
    }
  }

  return (
    <span>
      <button className="ghost" disabled={state.busy} onClick={stamp}>
        {publicKey ? "Stamp on Solana" : "Connect wallet to stamp"}
      </button>{" "}
      {state.msg && <span className={state.ok ? "ok" : "muted"} style={{ fontSize: 14 }}>{state.msg}</span>}
    </span>
  );
}
