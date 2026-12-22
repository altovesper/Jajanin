import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-bricolage" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: { default: "Jajanin · Pesan di jam pelajaran, ambil saat istirahat", template: "%s · Jajanin" },
  description: "Pesan-antar kantin sekolah dengan slot istirahat, koin sekolah, dan driver siswa. Proyek SCRIPTA Team.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${bricolage.variable} ${hanken.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh leading-6">{children}</body>
    </html>
  );
}
