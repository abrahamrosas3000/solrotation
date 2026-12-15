"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export interface NetHub { id: string; name: string; share: number; d7: number; coins: Array<{ id: string; sym: string; cap: number; up: boolean }> }

function rand(seed: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

/** Slowly rotating 3D point cloud: Solana at the core, narratives as hubs, coins as dots. Drag to rotate, click a hub to open it. */
export function NetworkCanvas({ hubs }: { hubs: NetHub[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const maxShare = Math.max(...hubs.map((h) => h.share));
    const maxD = Math.max(0.05, ...hubs.map((h) => Math.abs(h.d7)));
    const maxCap = Math.max(1, ...hubs.flatMap((h) => h.coins.map((c) => c.cap)));
    const n = hubs.length;
    const H = hubs.map((h, i) => {
      // Fibonacci sphere direction; gainers pulled toward the core.
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      const dist = 1 - (h.d7 / maxD) * 0.38;
      return { h, x: Math.cos(th) * r * dist, y: y * dist * 0.8, z: Math.sin(th) * r * dist, size: 4 + 12 * Math.sqrt(h.share / maxShare) };
    });
    const P: Array<{ x: number; y: number; z: number; s: number; up: boolean }> = [];
    for (const hb of H) {
      const spread = 0.1 + Math.sqrt(hb.h.coins.length) * 0.018;
      for (const c of hb.h.coins) {
        const u = rand(c.id + hb.h.id, 1), v = rand(c.id, 2), w = Math.cbrt(rand(c.id, 3));
        const t = 2 * Math.PI * u, ph = Math.acos(2 * v - 1);
        P.push({ x: hb.x + spread * w * Math.sin(ph) * Math.cos(t), y: hb.y + spread * w * Math.sin(ph) * Math.sin(t), z: hb.z + spread * w * Math.cos(ph), s: 1.4 + 2.6 * Math.pow(c.cap / maxCap, 0.3), up: c.up });
      }
    }
    // Faint dust around the core like the reference.
    for (let i = 0; i < 5200; i++) {
      const s = "d" + i, t = 2 * Math.PI * rand(s, 1), ph = Math.acos(2 * rand(s, 2) - 1), w = 0.95 * Math.pow(rand(s, 3), 0.45);
      P.push({ x: w * Math.sin(ph) * Math.cos(t), y: w * 0.8 * Math.sin(ph) * Math.sin(t), z: w * Math.cos(ph), s: 0.9 + rand(s, 4) * 0.9, up: rand(s, 5) > 0.12 });
    }
    let rotY = 0.4, rotX = -0.25, drag: null | { x: number; y: number; ry: number; rx: number } = null, raf = 0, hover = -1, moved = false;
    const start = performance.now();
    let W = 0, Ht = 0, dpr = 1;
    const resize = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; Ht = cv.clientHeight; cv.width = W * dpr; cv.height = Ht * dpr; };
    resize(); window.addEventListener("resize", resize);
    const proj = (x: number, y: number, z: number) => {
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const sc = Math.min(W, Ht) * 0.46, f = 3 / (3 + z2);
      return { X: W / 2 + x1 * sc * f, Y: Ht / 2 + y1 * sc * f, f, z: z2 };
    };
    let screenHubs: Array<{ X: number; Y: number; r: number }> = [];
    const pill = (X: number, Y: number, text: string, red: boolean) => {
      ctx.font = `500 ${11}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const w = ctx.measureText(text).width + 30, h = 22, x0 = X + 12, y0 = Y - h - 6;
      ctx.fillStyle = "#1d2228"; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 6); ctx.fill();
      ctx.fillStyle = red ? "#ff8a80" : "#9be7c4"; ctx.beginPath(); ctx.arc(x0 + 11, y0 + h / 2, 3, 0, 7); ctx.fill();
      ctx.fillStyle = "#f2f2f2"; ctx.fillText(text, x0 + 20, y0 + 15);
      ctx.strokeStyle = "#1d2228"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(x0 + 6, y0 + h); ctx.stroke();
    };
    const frame = (now: number) => {
      if (!drag) rotY += 0.0022;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Ht);
      const o = proj(0, 0, 0);
      // dots
      for (const p of P) {
        const q = proj(p.x, p.y, p.z);
        ctx.globalAlpha = Math.max(0.15, Math.min(1, 0.55 + (1 - q.z) * 0.35));
        ctx.fillStyle = p.up ? "#111" : "#8f8f8f";
        ctx.fillRect(q.X - (p.s * q.f) / 2, q.Y - (p.s * q.f) / 2, p.s * q.f, p.s * q.f);
      }
      ctx.globalAlpha = 1;
      screenHubs = H.map((hb) => { const q = proj(hb.x, hb.y, hb.z); return { X: q.X, Y: q.Y, r: hb.size * q.f }; });
      ctx.strokeStyle = "#111"; ctx.lineWidth = 0.8;
      for (const s of screenHubs) { ctx.beginPath(); ctx.moveTo(o.X, o.Y); ctx.lineTo(s.X, s.Y); ctx.stroke(); }
      H.forEach((hb, i) => {
        const s = screenHubs[i];
        ctx.beginPath(); ctx.arc(s.X, s.Y, s.r, 0, 7);
        if (hb.h.d7 >= 0) { ctx.fillStyle = "#111"; ctx.fill(); } else { ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 0.8; }
      });
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(o.X, o.Y, 4, 0, 7); ctx.fill();
      // labels: hovered hub, plus a rotating spotlight of two hubs
      const k = Math.floor((now - start) / 2600);
      const show = new Set([k % n, (k * 5 + 3) % n]); if (hover >= 0) show.add(hover);
      for (const i of show) {
        const hb = H[i], s = screenHubs[i];
        pill(s.X, s.Y, `${hb.h.name.toUpperCase()} ${hb.h.d7 >= 0 ? "+" : ""}${hb.h.d7.toFixed(2)} PP · ${hb.h.share.toFixed(1)}%`, hb.h.d7 < 0);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const hit = (e: PointerEvent) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return screenHubs.findIndex((s) => Math.hypot(s.X - x, s.Y - y) < Math.max(10, s.r + 4)); };
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, ry: rotY, rx: rotX }; moved = false; };
    const move = (e: PointerEvent) => {
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; rotY = drag.ry + dx * 0.006; rotX = Math.max(-1.2, Math.min(1.2, drag.rx + dy * 0.006)); }
      hover = hit(e); cv.style.cursor = hover >= 0 ? "pointer" : drag ? "grabbing" : "grab";
    };
    const up = (e: PointerEvent) => { const i = hit(e); if (drag && !moved && i >= 0) router.push(`/sector/${H[i].h.id}`); drag = null; };
    cv.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); cv.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [hubs, router]);
  return <canvas ref={ref} className="netc" aria-label="Rotating 3D network of Solana narratives and their tokens. Drag to rotate, click a narrative." />;
}
