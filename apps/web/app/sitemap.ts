import type { MetadataRoute } from "next";

const SITE = "https://jajanin.scripta.web.id";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/demo`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/kredit`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/app/panduan`, changeFrequency: "monthly", priority: 0.7 },
  ];
}
