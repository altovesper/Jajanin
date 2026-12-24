import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth"], variable: "--font-bricolage" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

const SITE = "https://jajanin.scripta.web.id";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Jajanin: pesan di jam pelajaran, ambil saat istirahat", template: "%s | Jajanin" },
  description: "Pesan-antar kantin sekolah dengan slot istirahat, koin sekolah, dan driver siswa. Coba demo tiga layar langsung di browser. Dibangun oleh SCRIPTA Team.",
  keywords: ["kantin sekolah", "pesan antar kantin", "aplikasi kantin", "koin sekolah", "SCRIPTA Team"],
  authors: [{ name: "SCRIPTA Team", url: "https://scripta.web.id" }],
  creator: "SCRIPTA Team",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE,
    siteName: "Jajanin",
    title: "Jajanin: pesan di jam pelajaran, ambil saat istirahat",
    description: "Pesan-antar kantin sekolah dengan slot istirahat, koin sekolah, dan driver siswa. Coba demo tiga layar langsung di browser. Dibangun oleh SCRIPTA Team.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Jajanin di web dan ponsel" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  robots: { index: true, follow: true },
};

// Structured data so search engines can show the product as an app built by SCRIPTA Team.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Jajanin",
  url: SITE,
  description: metadata.description,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web, Android, iOS",
  inLanguage: "id",
  image: `${SITE}/og.jpg`,
  offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
  creator: { "@type": "Organization", name: "SCRIPTA Team", url: "https://scripta.web.id" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${bricolage.variable} ${hanken.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh leading-6">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
