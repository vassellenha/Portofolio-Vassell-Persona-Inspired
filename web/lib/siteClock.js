// Jam situs: waktu Jakarta (WIB) + selisih yang bisa diatur pengunjung lewat jam di menara (sessionStorage).
// Dipakai HUD tanggal, jarum menara jam, dan easter egg Dark Hour (00:00-00:59 jam situs).
import { useEffect, useState } from "react";

const KEY = "vea:clock-offset"; // menit
export const CLOCK_EVENT = "vea:clock";

export function getOffset() {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}
export function setOffset(min) {
  try {
    if (min) sessionStorage.setItem(KEY, String(Math.round(min)));
    else sessionStorage.removeItem(KEY);
  } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CLOCK_EVENT));
}

const FMT = typeof Intl !== "undefined"
  ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" })
  : null;
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Waktu situs dalam WIB: { y, mo, d, h, mi, wd (0=Minggu), ms } */
export function siteNow(offsetMin = getOffset()) {
  const ms = Date.now() + offsetMin * 60000;
  const p = {};
  for (const x of FMT ? FMT.formatToParts(new Date(ms)) : []) p[x.type] = x.value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd: WD[p.weekday] ?? 0, ms };
}
export const isDarkHour = (t) => t.h === 0;

/** Fase bulan nyata: umur bulan (hari) dan bagian yang terang (0..1). Acuan bulan baru 6 Jan 2000 18:14 UTC. */
export function moonPhase(ms) {
  const SYN = 29.530588853;
  const days = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  const age = ((days % SYN) + SYN) % SYN;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYN)) / 2;
  return { age, lit, waxing: age < SYN / 2 };
}

/** Bagian hari ala HUD game. Mengembalikan [id, en]. */
export function partOfDay(h) {
  if (h === 0) return ["Dark Hour", "Dark Hour"];
  if (h < 5) return ["Dini Hari", "Late Night"];
  if (h < 7) return ["Subuh", "Early Morning"];
  if (h < 11) return ["Pagi", "Morning"];
  if (h < 15) return ["Siang", "Daytime"];
  if (h < 18) return ["Pulang Sekolah", "After School"];
  if (h < 21) return ["Malam", "Evening"];
  return ["Larut Malam", "Late Night"];
}

/** Hook: waktu situs, diperbarui tiap 15 detik dan saat jam diatur. null sebelum mount (hindari beda SSR). */
export function useSiteClock() {
  const [t, setT] = useState(null);
  useEffect(() => {
    const up = () => setT(siteNow());
    up();
    const id = setInterval(up, 15000);
    window.addEventListener(CLOCK_EVENT, up);
    return () => {
      clearInterval(id);
      window.removeEventListener(CLOCK_EVENT, up);
    };
  }, []);
  return t;
}
