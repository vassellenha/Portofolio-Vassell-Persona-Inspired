"use client";
// Menu utama: garis bawah tipis menandai bagian/halaman yang sedang dilihat + angka romawi tiap bagian.
// Di beranda: scroll-spy (Home, Profil, Skills). Di halaman section lain: menandai halaman yang terbuka.
// Pindah lewat transisi iris (data-nav="wipe", lihat NavFx) supaya tidak reload dan musik tetap jalan.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SECTIONS, sectionHref } from "../lib/sections";
import T from "./T";

export default function NavLinks() {
  const path = usePathname() || "/";
  const [spy, setSpy] = useState("home");

  useEffect(() => {
    if (path !== "/") return;
    const els = SECTIONS.filter((s) => s.page === "/")
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (!els.length) return;
    const pick = () => {
      const mid = window.innerHeight * 0.35;
      let cur = "home";
      for (const el of els) if (el.getBoundingClientRect().top <= mid) cur = el.id;
      setSpy(cur);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [path]);

  const active = path === "/" ? spy : SECTIONS.find((s) => s.page !== "/" && path.startsWith(s.page))?.id ?? (path.startsWith("/projek") ? "projects" : "");

  return (
    <ul className="flex w-max items-center gap-1 sm:gap-3">
      {SECTIONS.filter((s) => s.id !== "home").map(({ id, page, k, rn }) => {
        const on = active === id;
        const href = page === "/" && path === "/" ? `/#${id}` : sectionHref(id);
        return (
          <li key={id}>
            {/* semua link lewat transisi iris (NavFx): pindah langsung, tanpa gulir panjang */}
            <a href={href} data-nav="wipe" aria-current={on ? "true" : undefined} className={`nav-l${on ? " is-on" : ""}`}>
              {rn ? <span className="nav-rn">{rn}</span> : null}
              <T k={k} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
