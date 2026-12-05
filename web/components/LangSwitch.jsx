"use client";
// Pemilih bahasa ringkas ID / EN. Dipakai di navbar, start menu, dan Settings; semuanya sinkron
// lewat event "p3:lang" (lib/i18n.js). Status aktif ditandai CSS (html[data-lang]) -> tanpa kedip.
import { setLang } from "../lib/i18n";
import { useLang } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

export default function LangSwitch({ className = "", onPick }) {
  const lang = useLang();
  const pick = (l) => (e) => {
    e.stopPropagation();
    if (l !== lang) playSfx("click");
    setLang(l);
    onPick?.(l);
  };
  return (
    <div
      role="group"
      aria-label={lang === "en" ? "Language" : "Bahasa"}
      className={`lang-sw ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && e.stopPropagation()} // Esc / M tetap sampai ke handler global
    >
      {["id", "en"].map((l) => (
        <button
          key={l}
          type="button"
          data-l={l}
          aria-pressed={lang === l}
          aria-label={l === "id" ? "Bahasa Indonesia" : "English"}
          onClick={pick(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
