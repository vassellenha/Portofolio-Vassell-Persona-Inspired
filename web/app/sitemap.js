const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://web-nu-wine-25.vercel.app";
const PAGES = ["", "/proyek", "/referensi", "/playground", "/kontak"];

export default function sitemap() {
  return PAGES.map((p) => ({ url: `${SITE}${p}`, lastModified: new Date(), changeFrequency: "monthly", priority: p ? 0.8 : 1 }));
}
