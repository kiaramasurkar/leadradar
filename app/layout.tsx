import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LeadRadar — Permit-to-Prospect Engine",
  description:
    "Live NYC construction permit leads, scored with real NYPD crime data, built for Live Lion Security.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-bg text-text font-sans antialiased">
        <main className="flex-1 flex flex-col">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto max-w-7xl px-6 py-5 text-xs text-text-dim leading-relaxed">
            Built by Kiara Masurkar in one evening using NYC Open Data. Data
            refreshes every 12 hours. Nothing here touches Live Lion systems
            — imagine what&apos;s possible when it does. Next step: leads
            land directly in Salesforce as scored records.
          </div>
        </footer>
      </body>
    </html>
  );
}
