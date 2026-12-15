/** Solana narratives. Each is a CoinGecko category intersected with the Solana Ecosystem category. */
export interface SectorDef {
  id: string;
  name: string;
  /** CoinGecko category id */
  category: string;
  color: string;
}

export const SECTORS: SectorDef[] = [
  { id: "memes", name: "Memes", category: "solana-meme-coins", color: "#f5b13d" },
  { id: "pumpfun", name: "Pump.fun", category: "pump-fun", color: "#5cce14" },
  { id: "bonkfun", name: "BONK.fun", category: "letsbonk-fun-ecosystem", color: "#ff8a3d" },
  { id: "ai", name: "AI", category: "artificial-intelligence", color: "#a855f7" },
  { id: "ai-agents", name: "AI Agents", category: "ai-agents", color: "#c084fc" },
  { id: "depin", name: "DePIN", category: "depin", color: "#58a6ff" },
  { id: "rwa", name: "RWA", category: "real-world-assets-rwa", color: "#2dd4bf" },
  { id: "defi", name: "DeFi", category: "decentralized-finance-defi", color: "#60a5fa" },
  { id: "dex", name: "DEXes", category: "decentralized-exchange", color: "#38bdf8" },
  { id: "lending", name: "Lending", category: "lending-borrowing", color: "#818cf8" },
  { id: "lst", name: "Liquid staking", category: "liquid-staking-tokens", color: "#34d399" },
  { id: "payments", name: "Payments", category: "payment-solutions", color: "#f472b6" },
  { id: "gaming", name: "Gaming", category: "gaming", color: "#fb7185" },
  { id: "socialfi", name: "SocialFi", category: "socialfi", color: "#facc15" },
];

export const sectorById = (id: string) => SECTORS.find((s) => s.id === id);
