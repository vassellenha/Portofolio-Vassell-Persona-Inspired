"use client";
// Menu utama: slab putih miring untuk bagian yang sedang dilihat + angka romawi tiap bagian.
// Di beranda: scroll-spy (Home, Profil, Skills). Di halaman section lain: menandai halaman yang terbuka.
// Pindah halaman lewat sapuan (data-nav="wipe", lihat NavFx) supaya tidak reload dan musik tetap jalan.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SECTIONS, sectionHref } from "../lib/sections";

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
    <ul className="flex w-max gap-1 sm:gap-2">
      {SECTIONS.map(({ id, page, label, rn }) => {
        const on = active === id;
        const here = page === path;
        const href = here && page === "/" ? `/#${id}` : sectionHref(id);
        return (
          <li key={id}>
            <a
              href={href}
              data-nav={here ? undefined : "wipe"}
              aria-current={on ? "true" : undefined}
              className={`block -skew-x-12 px-3 py-2 text-xs font-black uppercase italic tracking-tighter transition-colors duration-100 sm:text-sm ${
                on ? "bg-[#eaf2ff] text-[#061a44]" : "text-[#eaf2ff] hover:bg-[#2fd9ff] hover:text-[#061a44]"
              }`}
            >
              <span className="inline-block skew-x-12">
                {rn ? <span className="nav-rn">{rn}</span> : null}
                {label}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
