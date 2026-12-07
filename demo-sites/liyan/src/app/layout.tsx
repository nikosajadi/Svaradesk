import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kafé Liyan", template: "%s | Kafé Liyan" },
  description: "Coffee, cardamom buns and a quiet corner. A demo café.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="cafe-photo flex min-h-screen flex-col bg-[#fbf8f1] text-stone-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />

        {/* Support chat: the only thing a site needs to add */}
        <script src="/widget.js" data-key="pk_liyan_demo" async />
      </body>
    </html>
  );
}
