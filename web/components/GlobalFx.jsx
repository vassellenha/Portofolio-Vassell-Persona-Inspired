"use client";
// Client Component global & kecil: tombol/shortcut M (buka menu P3R lewat MenuPortal), Konami Code, efek klik "slash", SFX klik.
// Komponen berat (Wheel, overlay Konami) di-lazy-load hanya saat dibutuhkan.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { playSfx } from "../lib/sfx";
import { visitStart } from "./ElapsedClock";
import { prefersReduced } from "../lib/prefs";
import { useT } from "../lib/useLang";
import T from "./T";

const TakeYourHeart = dynamic(() => import("./TakeYourHeart"), { ssr: false });

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const isTyping = (t) =>
  !!t && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === "INPUT" && !["checkbox", "radio", "range", "button"].includes(t.type)));

export default function GlobalFx() {
  const t = useT();
  const [heart, setHeart] = useState(false);

  // Hemat render: animasi CSS di section yang sedang tidak terlihat dihentikan sementara (.fx-off),
  // dipasang ulang tiap pindah halaman karena section-nya berganti.
  const path = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("fx-off", !e.isIntersecting)), { rootMargin: "150px 0px" });
    const t = setTimeout(() => document.querySelectorAll("main section, footer").forEach((s) => io.observe(s)), 50);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [path]);

  // atribut dwibahasa (aria-label, alt, title), <html lang>, dan judul tab: ikuti bahasa aktif.
  // Diterapkan saat bahasa / halaman berganti DAN setiap DOM berubah (MutationObserver): komponen yang dimuat
  // belakangan (Jukebox) atau di-render ulang React (label Putar/Jeda) menulis nilai ID lagi, jadi disamakan ulang.
  useEffect(() => {
    const TITLES = { Proyek: "Projects", Kontak: "Contact", Referensi: "References" };
    const ID_OF = Object.fromEntries(Object.entries(TITLES).map(([k, v]) => [v, k]));
    let busy = false;
    const apply = () => {
      busy = true;
      const root = document.documentElement;
      const en = root.dataset.lang === "en";
      const lang = en ? "en" : "id";
      if (root.lang !== lang) root.lang = lang;
      document.querySelectorAll("[data-aa]").forEach((el) => {
        const v = en ? el.dataset.ae : el.dataset.ai;
        if (v != null && el.getAttribute(el.dataset.aa) !== v) el.setAttribute(el.dataset.aa, v);
      });
      // "Proyek | Vassell Enha Atthayya" <-> "Projects | Vassell Enha Atthayya" (judul beranda sama di kedua bahasa)
      const [head, ...rest] = document.title.split(" | ");
      const next = en ? TITLES[head] : ID_OF[head];
      if (rest.length && next) document.title = [next, ...rest].join(" | ");
      busy = false;
    };
    let raf = 0;
    const schedule = () => {
      if (busy || raf) return;
      raf = requestAnimationFrame(() => ((raf = 0), apply()));
    };
    apply();
    const t = setTimeout(apply, 120); // sesudah halaman baru terpasang
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-label", "alt", "title", "placeholder", "data-ae"] });
    mo.observe(document.head, { subtree: true, childList: true, characterData: true });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    window.addEventListener("p3:lang", apply);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("p3:lang", apply);
    };
  }, [path]);

  // catat kapan pengunjung tiba (dipakai penghitung "time elapsed" di menu pembuka & menu cepat)
  useEffect(() => {
    visitStart();
  }, []);

  // M = menu P3R yang sama dengan menu pembuka (animasi nyebur air), dipasang di MenuPortal.jsx
  const openMenu = useCallback(() => {
    const c = document.documentElement.classList;
    if (document.querySelector(".menu-ov") || c.contains("intro") || c.contains("iris") || c.contains("darkhour") || c.contains("is-admin")) return; // hanya di portofolio aktif (dan tidak saat Dark Hour)
    playSfx("open");
    window.dispatchEvent(new Event("p3:open-menu"));
  }, []);
  const closeHeart = useCallback(() => setHeart(false), []);

  useEffect(() => {
    let buf = [];

    const toggleSecret = () => {
      const root = document.documentElement;
      const on = !root.hasAttribute("data-secret");
      if (on) root.setAttribute("data-secret", "");
      else root.removeAttribute("data-secret");
      try {
        localStorage.setItem("p5:secret", on ? "1" : "0");
      } catch {}
      if (on) {
        playSfx("secret");
        setHeart(true);
      }
    };

    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      buf = [...buf, k].slice(-KONAMI.length);
      if (buf.join("|") === KONAMI.join("|")) {
        buf = [];
        toggleSecret();
        return;
      }
      if (k === "m") {
        e.preventDefault();
        // M membuka menu, M lagi menutupnya
        if (document.querySelector(".menu-ov")) window.dispatchEvent(new Event("p3:close-menu"));
        else openMenu();
      }
    };

    const reduce = { get matches() { return prefersReduced(); } };
    const onDown = (e) => {
      if (e.target.closest?.("button,a,[role=button]")) playSfx("click");
      if (reduce.matches) return;
      const s = document.createElement("span");
      s.className = "slash-fx";
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      s.setAttribute("aria-hidden", "true");
      s.addEventListener("animationend", () => s.remove(), { once: true });
      document.body.appendChild(s);
    };

    const onChange = (e) => e.target.matches?.("input[data-flip]") && playSfx("flip");
    document.addEventListener("change", onChange);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("change", onChange);
    };
  }, [openMenu]);

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        aria-label={t("btn.menuAria")}
        aria-haspopup="dialog"
        className="p3-mbtn"
      >
        {/* gaya item terpilih di menu P3R: bilah putih-pink, pita hitam, huruf Anton */}
        <i className="p3-mbtn-w" aria-hidden="true" />
        <b>M</b>
        <small>
          <T k="btn.menu" />
        </small>
      </button>
      {heart && <TakeYourHeart onDone={closeHeart} />}
    </>
  );
}
