"use client";
// Penjaga performa. Mengukur kelancaran beberapa detik pertama setelah halaman terbuka; kalau perangkat
// atau browser-nya tidak kuat (HP kelas bawah, mode hemat baterai, browser bawaan Instagram/WhatsApp),
// pasang kelas html.lite: efek dekor yang berat (blur, latar bergerak, kilau air, gelembung) dimatikan,
// tampilan & animasi inti tetap. Disimpan per sesi supaya halaman berikutnya langsung ringan.
// Deteksi awal (UA in-app, RAM/CPU kecil, Save-Data) sudah dilakukan di skrip <head> (layout.js).
import { useEffect } from "react";

const FRAMES = 150; // ~2,5 detik pada 60 fps
const SLOW_AVG_MS = 24; // rata-rata di atas ini = di bawah ~42 fps
const JANK_MS = 34; // frame yang terlambat (terasa patah-patah)

export default function PerfGuard() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("lite") || root.classList.contains("rm") || root.classList.contains("is-admin")) return;
    let raf = 0;
    let n = 0;
    let sum = 0;
    let jank = 0;
    let last = 0;
    const tick = (t) => {
      if (document.hidden) {
        last = 0;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (last) {
        const dt = t - last;
        // jeda sangat panjang (tab dipindah, alert) tidak dihitung
        if (dt < 300) {
          sum += dt;
          n += 1;
          if (dt > JANK_MS) jank += 1;
        }
      }
      last = t;
      if (n < FRAMES) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (sum / n > SLOW_AVG_MS || jank > n * 0.2) {
        root.classList.add("lite");
        try {
          sessionStorage.setItem("vea:lite", "1");
        } catch {}
        window.dispatchEvent(new Event("vea:lite"));
      }
    };
    const begin = setTimeout(() => (raf = requestAnimationFrame(tick)), 1200);
    return () => {
      clearTimeout(begin);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
