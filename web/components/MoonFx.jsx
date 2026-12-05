"use client";
// Gerak bulan hero: paralaks halus mengikuti scroll (bulan naik pelan) dan kursor (bergeser sedikit).
// Hanya menulis 3 CSS variable di .p3-moon; animasi lainnya murni CSS. Motion Reduced = diam.
import { useEffect } from "react";
import { prefersReduced } from "../lib/prefs";

export default function MoonFx() {
  useEffect(() => {
    const el = document.querySelector(".p3-moon");
    if (!el || prefersReduced()) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;
    const tick = () => {
      raf = 0;
      tx += (mx - tx) * 0.08;
      ty += (my - ty) * 0.08;
      const sy = Math.min(window.scrollY, 900);
      el.style.setProperty("--mx", `${tx.toFixed(2)}px`);
      el.style.setProperty("--my", `${(ty - sy * 0.18).toFixed(2)}px`);
      el.style.setProperty("--ms", (1 + Math.min(sy, 600) / 6000).toFixed(4));
      if (Math.abs(mx - tx) > 0.1 || Math.abs(my - ty) > 0.1) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * -18;
      my = (e.clientY / window.innerHeight - 0.5) * -12;
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", kick, { passive: true });
    kick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", kick);
    };
  }, []);
  return null;
}
