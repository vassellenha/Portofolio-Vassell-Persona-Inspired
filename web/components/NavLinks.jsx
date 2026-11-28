"use client";
// Menu utama: slab putih miring untuk bagian yang sedang dilihat (scroll-spy) + angka romawi tiap bagian.
import { useEffect, useState } from "react";

export default function NavLinks({ items }) {
  const [active, setActive] = useState(items[0][0]);

  useEffect(() => {
    const els = items.map(([href]) => document.querySelector(href)).filter(Boolean);
    if (!els.length) return;
    const pick = () => {
      const mid = window.innerHeight * 0.35;
      let cur = items[0][0];
      for (const el of els) if (el.getBoundingClientRect().top <= mid) cur = `#${el.id}`;
      setActive(cur);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [items]);

  return (
    <ul className="flex w-max gap-1 sm:gap-2">
      {items.map(([href, label, rn]) => {
        const on = active === href;
        return (
          <li key={href}>
            <a
              href={href}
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
