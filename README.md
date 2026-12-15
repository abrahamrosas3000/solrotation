# SolRotation — where is Solana's money rotating?

**Live:** https://solrotation.onrender.com · Data by [CoinGecko API](https://www.coingecko.com/en/api)

Market cap gets the headlines. **Share** tells you where money is actually moving. SolRotation tracks 14 Solana narratives (Memes, Pump.fun, BONK.fun, AI, AI Agents, DePIN, RWA, DeFi, DEXes, Lending, Liquid staking, Payments, Gaming, SocialFi) and shows which ones are taking a bigger slice of Solana's narrative value and which are being sold to pay for it.

- **Rotation map:** 30-day vs 7-day share change → Leading / Fading / Lagging / Emerging.
- **Leaderboard:** share, share change (pp) over 7d and 30d, market cap, phase.
- **Sector pages:** the coins that drove the move.
- **Daily report:** one auto-written, shareable report per UTC day with a "Share on X" button, frozen and hashed.
- **Stamp on Solana:** any reader can sign the report's hash into a Solana mainnet Memo with their own wallet, proving the report existed unchanged at that time.

![Home](docs/sr-home.png)
![Daily report](docs/sr-report.png)
![Sector](docs/sr-sector.png)

Demo video: [docs/solrotation-demo.mp4](docs/solrotation-demo.mp4)

Built from scratch during the CoinGecko × Superteam hackathon (December 2026).

## Setup

Requires Node.js 22.13+.

```bash
git clone https://github.com/abrahamrosas3000/solrotation.git
cd solrotation
npm install
cp .env.example .env   # put your CoinGecko key in COINGECKO_API_KEY
npm run dev            # http://localhost:3000
```

Production: `npm run build && npm run start` (honors `PORT`). On Render: build `npm install && npm run build`, start `npm run start`, env `COINGECKO_API_KEY`, `NODE_VERSION=22`, `DB_PATH`.

## How CoinGecko API is used

CoinGecko is the only data source. Every 10 minutes (cached):

- `/coins/markets?category=solana-ecosystem` (4 pages) defines the Solana universe.
- `/coins/markets?category=<narrative>&price_change_percentage=24h,7d,30d` for each of the 14 narrative categories, intersected with the Solana universe.
- `/coins/categories` for context.

Method: past market cap = current cap ÷ (1 + price change), assuming constant supply. Share = narrative cap ÷ the combined cap of all tracked coins (each coin counted once). SOL, stablecoins, tokenized stocks/treasuries/gold and bridged assets are excluded so they don't drown the narratives. Every table lists the endpoints it came from, and every page credits "Data by CoinGecko API".

## How Solana is used

- Each daily report is hashed (sha256). Readers connect any Solana wallet (Wallet Standard: Phantom, Solflare, Backpack) and sign a **Memo program** transaction on mainnet: `solrotation:v1:<date>:<sha256>:up=<leader>;down=<laggard>` (~0.000005 SOL, paid by the signer).
- The server verifies the transaction on-chain (memo present in the logs, no error) before listing the stamp, with an Explorer link. Anyone can re-check the hash against the published report.
- The analysis itself is Solana-only: the universe is CoinGecko's Solana Ecosystem category, with Solana launchpad narratives (Pump.fun, BONK.fun) tracked separately.

## Limitations

- Past share uses price change as a proxy (supply changes, new listings and delistings are not modelled).
- Coins can belong to several narratives; shares of narratives therefore sum to more than 100%.
- Not financial advice.

## License

MIT
