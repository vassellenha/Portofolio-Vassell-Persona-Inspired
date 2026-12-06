"use client";
// Kontrol halaman detail proyek: ← / → (atau geser kiri/kanan di HP) pindah proyek, Esc kembali ke daftar.
// Memicu klik pada tautan yang sudah ada (data-key), jadi transisi riak air NavFx tetap jalan.
// Juga memusatkan baris Lv aktif di daftar proyek yang digulir ke samping (HP).
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const go = (key) => document.querySelector(`a[data-key="${key}"]`)?.click();
const busy = () => document.querySelector(".menu-ov") || document.documentElement.classList.contains("intro");

export default function ProjectKeys() {
  const pathname = usePathname();
  // daftar proyek versi HP digulir ke samping: pusatkan proyek yang sedang dibuka (tanpa menggulir halaman).
  // Diulang tiap ganti proyek karena pindah dari daftar tidak memuat ulang halaman.
  useEffect(() => {
    const cur = document.querySelector(".bc-row.is-cur");
    const list = cur?.closest("ol");
    if (cur && list && list.scrollWidth > list.clientWidth) list.scrollTo({ left: list.scrollLeft + cur.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - cur.offsetWidth) / 2, behavior: "smooth" });
  }, [pathname]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.target?.closest?.("input,textarea,select,[contenteditable=true]") || busy()) return;
      const key = { ArrowLeft: "prev", ArrowRight: "next", Escape: "back" }[e.key];
      if (!key) return;
      e.preventDefault();
      go(key);
    };
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    const onStart = (e) => {
      const t = e.touches[0];
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = Date.now();
    };
    const onEnd = (e) => {
      if (busy() || e.target?.closest?.(".px-gallery,.px-stage")) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (Date.now() - t0 < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) go(dx < 0 ? "next" : "prev");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, []);
  return null;
}
