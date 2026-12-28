import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "NusantaraGeo — Atlas Petualangan Indonesia",
  description: "Game Edukasi Geografi & Budaya Indonesia Interaktif Multiplayer",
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
      <body
        className={`${plusJakartaSans.className} bg-[#0A1628] text-slate-100 min-h-screen antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
