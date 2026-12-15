export const usd = (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1e9 ? `$${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `$${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `$${(a / 1e3).toFixed(1)}K` : `$${a.toFixed(2)}`;
  return v < 0 ? `-${s}` : s;
};
export const pct = (v: number, d = 1) => `${v > 0 ? "+" : ""}${v.toFixed(d)}%`;
export const pp = (v: number, d = 2) => `${v > 0 ? "+" : ""}${v.toFixed(d)} pp`;
