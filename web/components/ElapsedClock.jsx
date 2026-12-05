"use client";

// "Time elapsed": berapa lama pengunjung sudah berada di website (memento mori / memento vivere).
// Waktu mulai disimpan di sessionStorage, jadi angkanya terus jalan saat pindah section, membuka menu cepat,
// bahkan setelah halaman dimuat ulang di tab yang sama. Tampil sebagai kotak putih bergaris tipis
// seperti kotak "current wallet" di menu P3R.
import { useEffect, useState } from "react";
import { ax } from "./T";

const KEY = "p3:t0";

export function visitStart() {
  try {
    const v = Number(sessionStorage.getItem(KEY));
    if (v > 0) return v;
    const now = Date.now();
    sessionStorage.setItem(KEY, String(now));
    return now;
  } catch {
    return (globalThis.__p3t0 ||= Date.now());
  }
}

const pad = (n) => String(n).padStart(2, "0");
export function fmtElapsed(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}h ${pad(Math.floor(s / 60) % 60)}m ${pad(s % 60)}s`;
}

export default function ElapsedClock({ className = "" }) {
  const [txt, setTxt] = useState("0h 00m 00s");
  useEffect(() => {
    const t0 = visitStart();
    let id = 0;
    const tick = () => {
      const ms = Date.now() - t0;
      setTxt(fmtElapsed(ms));
      // selaraskan ke pergantian detik berikutnya supaya tidak meleset
      id = setTimeout(tick, 1000 - (ms % 1000) + 5);
    };
    tick();
    return () => clearTimeout(id);
  }, []);
  return (
    <div className={`p3-elapsed ${className}`} role="timer" {...ax(`Lama berkunjung ${txt}`, `Time on site ${txt}`)}>
      <b>{txt}</b>
      <span>time elapsed</span>
    </div>
  );
}
