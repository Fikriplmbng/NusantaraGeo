import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NusantaraGeo",
  description: "Game Edukasi Geografi & Budaya Interaktif Multiplayer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        {/* Mencegah Dark Reader / Auto Dark Mode membalikkan warna kanvas Street View */}
        <meta name="darkreader-lock" />
      </head>
      <body className={`${inter.className} bg-slate-900 text-slate-100 min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}