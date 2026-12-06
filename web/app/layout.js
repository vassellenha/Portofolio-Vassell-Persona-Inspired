import { readFile, access } from "node:fs/promises";
import path from "node:path";
import localFont from "next/font/local";
import "./globals.css";
import Header from "../components/Header";
import JukeboxLoader from "../components/JukeboxLoader";
import GlobalFx from "../components/GlobalFx";
import PerfGuard from "../components/PerfGuard";
import NavFx from "../components/NavFx";
import Intro from "../components/Intro";
import MenuPortal from "../components/MenuPortal";
import DateHud from "../components/DateHud";
import DarkHour from "../components/DarkHour";
import Announce from "../components/Announce";
import site from "../data/site.json";
import T from "../components/T";


// Expose Regular: hanya untuk tulisan di sisi belakang kartu nama. Teks lain tetap font sistem.
const fontExpose = localFont({ src: "./fonts/expose.woff2", variable: "--font-expose", display: "swap", weight: "400", preload: false });
// Anton (SIL OFL): huruf tegak ramping super tebal untuk menu pembuka gaya P3R (nama besar & daftar menu)
const fontAnton = localFont({ src: "./fonts/anton.woff2", variable: "--font-anton", display: "block", weight: "400" });
// Lato (SIL OFL): tipografi layar judul & start menu (TitleScreen), mengikuti layar yang disetujui
const fontLato = localFont({
  src: [
    { path: "./fonts/lato-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/lato-latin-900-normal.woff2", weight: "900", style: "normal" },
    { path: "./fonts/lato-latin-900-italic.woff2", weight: "900", style: "italic" },
  ],
  variable: "--font-lato",
  display: "block",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://web-nu-wine-25.vercel.app";
// Judul & deskripsi bisa diubah dari panel admin (SISTEM > SEO) lewat data/site.json
const DESC = site.seo?.description || "Portofolio Vassell Enha Atthayya, Full Stack Developer & mahasiswa Sistem Informasi Telkom University — bertema Persona 3.";
const TITLE = site.seo?.title || "Vassell Enha Atthayya — Full Stack Developer";

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: "%s | Vassell Enha Atthayya" },
  description: DESC,
  keywords: ["Vassell Enha Atthayya", "Marcell", "Full Stack Developer", "Next.js", "Telkom University", "portfolio"],
  authors: [{ name: "Vassell Enha Atthayya", url: SITE }],
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: SITE, siteName: "Vassell Enha Atthayya", title: TITLE, description: DESC, locale: "id_ID" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecf3fe" },
    { media: "(prefers-color-scheme: dark)", color: "#061a44" },
  ],
};

// Dijalankan sebelum paint: tema, bahasa (vea:lang), dan motion (vea:motion; tanpa nilai = setelan OS).
// Mencegah kedip tema/bahasa. html.rm = gerak dikurangi (menggantikan media query prefers-reduced-motion).
// Bawaan untuk pengunjung baru (tema, bahasa, musik, SFX, opening, mode perekrut) diatur dari panel admin (data/site.json).
// Halaman /admin: tanpa layar judul, elemen situs disembunyikan (html.is-admin).
const CFG = JSON.stringify({
  theme: site.defaults?.theme || "system",
  lang: site.defaults?.lang || "id",
  music: site.defaults?.music || "off",
  sfx: site.defaults?.sfx || "on",
  opening: site.features?.opening !== false,
  recruiter: !!site.recruiterMode,
});
const THEME_SCRIPT = `(function(){try{var C=${CFG};var r=document.documentElement,mm=function(q){return window.matchMedia(q).matches};var adm=location.pathname.indexOf('/admin')===0;if(adm)r.classList.add('is-admin');var t=localStorage.getItem('theme');r.classList.toggle('dark',t?t==='dark':C.theme==='system'?mm('(prefers-color-scheme: dark)'):C.theme!=='light');var l=(localStorage.getItem('vea:lang')||C.lang)==='en'?'en':'id';r.setAttribute('data-lang',l);r.lang=l;var m=localStorage.getItem('vea:motion');var rm=m?m==='reduced':mm('(prefers-reduced-motion: reduce)');r.classList.toggle('rm',rm);if(!adm&&C.opening&&!C.recruiter&&!sessionStorage.getItem('p5:intro')&&!rm)r.classList.add('intro');if(localStorage.getItem('p5:secret')==='1')r.setAttribute('data-secret','');var mu=localStorage.getItem('vea:music');if(mu==='off'||(mu!=='on'&&(C.music!=='on'||C.recruiter)))sessionStorage.setItem('p5:bgm-off','1');if(C.sfx==='off'&&localStorage.getItem('p5:sfx')===null)localStorage.setItem('p5:sfx','0');var nv=navigator,ua=nv.userAgent||'';if(sessionStorage.getItem('vea:lite')==='1'||/Instagram|FBAN|FBAV|FB_IAB|FBIOS|Line\\/|WhatsApp|TikTok|musical_ly|BytedanceWebview|Snapchat|Twitter/i.test(ua)||(nv.connection&&nv.connection.saveData)||(mm('(pointer: coarse)')&&((nv.deviceMemory&&nv.deviceMemory<=4)||(nv.hardwareConcurrency&&nv.hardwareConcurrency<=4))))r.classList.add('lite')}catch(e){}})()`;

// Baca playlist.json di server saat build; hanya lagu yang file-nya benar-benar ada yang dikirim ke client.
async function loadTracks() {
  const dir = path.join(process.cwd(), "public", "music");
  try {
    const raw = JSON.parse(await readFile(path.join(dir, "playlist.json"), "utf8"));
    const list = Array.isArray(raw) ? raw : raw.tracks ?? [];
    const safe = (f) => {
      if (typeof f !== "string" || !f.trim()) return null;
      const p = path.posix.normalize(f.replace(/\\/g, "/"));
      return p === "." || p.startsWith("..") || p.startsWith("/") ? null : p;
    };
    const out = [];
    for (const t of list) {
      const file = safe(t.file);
      if (!file) continue;
      try {
        await access(path.join(dir, file));
      } catch {
        continue;
      }
      const cover = safe(t.cover);
      let coverOk = false;
      if (cover) {
        try {
          await access(path.join(dir, cover));
          coverOk = true;
        } catch {}
      }
      out.push({
        title: String(t.title ?? file),
        artist: String(t.artist ?? ""),
        file: `/music/${file}`,
        duration: t.duration ?? "",
        cover: coverOk ? `/music/${cover}` : null,
      });
    }
    // Lagu pembuka (opsional): hanya dipakai bila file-nya ada di daftar di atas.
    const iFile = safe(raw.intro?.file);
    const cueAt = Number(raw.intro?.cue);
    const cue = iFile && Number.isFinite(cueAt) && out.some((t) => t.file === `/music/${iFile}`) ? { src: `/music/${iFile}`, at: cueAt } : null;
    return { tracks: out, cue };
  } catch {
    return { tracks: [], cue: null };
  }
}

export default async function RootLayout({ children }) {
  const { tracks, cue } = await loadTracks();
  return (
    <html lang="id" className={`dark ${fontExpose.variable} ${fontAnton.variable} ${fontLato.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans text-fg antialiased">
        {/* latar dekoratif global ala P3R "Dark Hour" bawah laut: tetap di belakang semua halaman, ikut tema */}
        <div className="site-bg" aria-hidden="true">
          <i className="sb-glow sb-a" />
          <i className="sb-glow sb-b" />
          <i className="sb-shaft" />
          <i className="sb-lines" />
          <i className="sb-dots" />
          <i className="sb-moon" />
          <i className="sb-bub" />
        </div>
        <a
          href="#main"
          className="absolute left-2 top-2 z-[60] -translate-y-20 bg-red px-4 py-2 font-black uppercase text-[#ecf3fe] focus:translate-y-0"
        >
          <T k="nav.skip" />
        </a>
        <div aria-hidden="true" className="wipe">
          <i className="w-b" />
          <i className="w-a" />
        </div>
        <Intro cue={cue} theme={tracks[0]?.file ?? null} />
        <Header />
        {children}
        {/* Di root layout: tetap bermain saat navigasi antar halaman */}
        {site.features?.jukebox !== false && <JukeboxLoader tracks={tracks} />}
        <GlobalFx />
        {/* mode ringan otomatis untuk HP lemah & browser bawaan Instagram/WhatsApp (html.lite) */}
        <PerfGuard />
        <NavFx />
        <MenuPortal />
        {/* HUD gaya game: tanggal + fase bulan, lantai Tartarus + Guide, dan easter egg Dark Hour */}
        <DateHud />
        {site.features?.darkHour !== false && <DarkHour />}
        {site.announcement?.on && (site.announcement.text || site.announcement.en) && <Announce cfg={site.announcement} />}
      </body>
    </html>
  );
}
