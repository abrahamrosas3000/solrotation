import type { Metadata } from "next";
import Link from "next/link";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { WalletProviders } from "@/components/WalletProviders";
import { WalletButton } from "@/components/WalletButton";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", weight: ["500", "700"] });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_WEB_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000"),
  title: "SolRotation: where is Solana's money rotating?",
  description: "Live share of Solana narratives (AI, DePIN, RWA, memes...) from CoinGecko data, with a daily rotation report you can stamp on Solana.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>
        <WalletProviders>
          <div className="wrap">
            <header className="top">
              <Link href="/" className="brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.svg" alt="" />
                SolRotation
              </Link>
              <nav className="nav">
                <Link href="/report" className="tg">Daily report</Link>
                <WalletButton />
              </nav>
            </header>
            {children}
            <footer className="attr">
              <span>
                Data by{" "}
                <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>. Not financial advice.
              </span>
              <span>Reports are stamped on Solana with the Memo program.</span>
            </footer>
          </div>
        </WalletProviders>
      </body>
    </html>
  );
}
