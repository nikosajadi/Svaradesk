import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Brisvik", template: "%s | Brisvik" },
  description: "Simple clothes for Nordic weather. A demo store.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="shop-photo flex min-h-screen flex-col bg-stone-50 text-slate-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />

        {/* Support chat: the only thing a site needs to add */}
        <script src="/widget.js" data-key="pk_brisvik_demo" async />
      </body>
    </html>
  );
}
