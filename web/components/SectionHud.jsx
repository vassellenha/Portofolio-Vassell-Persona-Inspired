"use client";
// Dua HUD yang mengikuti section yang sedang dilihat:
//  - teks panduan ala "Guide" menu P3R di kanan bawah: kalimat pendek sesuai section
// Section = setiap <section> langsung di dalam <main>. Section yang sudah punya panduan sendiri tidak diberi panduan ganda.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useX } from "../lib/useLang";

const GUIDE = {
  home: ["Mau mulai dari mana?", "Where do you want to start?"],
  profile: ["Mau kenal lebih dekat?", "Want to get to know me?"],
  skills: ["Skill mana yang mau kamu lihat?", "Which skill do you want to view?"],
  projects: ["Proyek mana yang mau kamu buka?", "Which project do you want to open?"],
  references: ["Siapa yang mau kamu sapa?", "Who do you want to visit?"],
  playground: ["Mau main sebentar?", "Up for a quick game?"],
  contact: ["Mau kirim pesan?", "Want to send a message?"],
};

export default function SectionHud() {
  const x = useX();
  const path = usePathname();
  const [s, setS] = useState(null);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const secs = [...document.querySelectorAll("main > section, main > div > section")].filter((el) => el.offsetHeight > 120);
      if (!secs.length) return setS(null);
      const line = window.innerHeight * 0.4;
      let i = 0;
      secs.forEach((el, k) => {
        if (el.getBoundingClientRect().top <= line) i = k;
      });
      const el = secs[i];
      const h = el.querySelector("h1, h2");
      const name = (h?.innerText || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 28);
      const own = !!el.querySelector(".skm-guide, .pv-guide");
      setS({ floor: i + 1, total: secs.length, name, id: el.id, own });
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    const t = setTimeout(read, 400);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    window.addEventListener("p3:lang", kick);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      window.removeEventListener("p3:lang", kick);
    };
  }, [path]);

  if (!s) return null;
  const g = GUIDE[s.id] ?? (path?.startsWith("/projek") ? GUIDE.projects : null);
  return (
    <>
      {g && !s.own && (
        <p className="guide-hud" aria-hidden="true" key={`g-${s.id}`}>
          <span>{x(g[0], g[1])}</span>
          <small>Guide</small>
        </p>
      )}
    </>
  );
}
