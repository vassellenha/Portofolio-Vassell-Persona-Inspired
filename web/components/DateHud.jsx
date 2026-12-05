"use client";
// HUD tanggal ala layar jalan-jalan P3R (desain sendiri): pita biru miring di kanan atas,
// kata latar WEEKDAY / WEEKEND / DARK HOUR, tanggal besar miring, hari, bagian hari, dan ikon fase bulan
// yang dihitung dari tanggal sungguhan. Waktu = jam situs (WIB + selisih jam menara).
import { useEffect, useState } from "react";
import { useSiteClock, moonPhase, partOfDay, isDarkHour } from "../lib/siteClock";
import { litPath } from "./MissionLogs";
import { useX } from "../lib/useLang";

const WD_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const WD_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PhaseIcon({ ms, size = 34 }) {
  const { lit, waxing } = moonPhase(ms);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="dhud-moon">
      <circle cx="50" cy="50" r="46" className="dhud-moon-ring" />
      <circle cx="50" cy="50" r="40" className="dhud-moon-dark" />
      {lit > 0.01 && <path d={litPath(lit)} className="dhud-moon-lit" transform={waxing ? undefined : "translate(100 0) scale(-1 1)"} />}
    </svg>
  );
}

// Siang hari (06:00-17:59) = matahari; sore menjelang malam berwarna jingga. Malam = bulan dengan fase asli hari itu.
export function SunIcon({ h, size = 34 }) {
  const late = h >= 15;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={`dhud-sun ${late ? "is-late" : ""}`}>
      <circle cx="50" cy="50" r="46" className="dhud-moon-ring" />
      <g className="dhud-rays">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M50 12v12" transform={`rotate(${i * 45} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="17" className="dhud-sun-core" />
    </svg>
  );
}

export default function DateHud() {
  const t = useSiteClock();
  const x = useX();
  // hanya tampil di bagian atas halaman, supaya tidak menutupi konten saat di-scroll
  const [up, setUp] = useState(true);
  useEffect(() => {
    const f = () => setUp(window.scrollY < 140);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  if (!t) return null;
  const dh = isDarkHour(t);
  const [pid, pen] = partOfDay(t.h);
  const { lit } = moonPhase(t.ms);
  const pct = Math.round(lit * 100);
  const day = t.h >= 6 && t.h < 18;
  return (
    <div className={`dhud ${dh ? "is-dh" : ""} ${up ? "" : "is-away"}`} role="status" aria-label={x(`Tanggal ${t.d}/${t.mo}, ${pid}`, `Date ${t.mo}/${t.d}, ${pen}`)}>
      <span className="dhud-txt" aria-hidden="true">
        <span className="dhud-row">
          <b className="dhud-d">{x(`${t.d}/${t.mo}`, `${t.mo}/${t.d}`)}</b>
          <span className="dhud-wd">{x(WD_ID[t.wd], WD_EN[t.wd])}</span>
        </span>
        <span className="dhud-part">{x(pid, pen)}</span>
      </span>
      <span className="dhud-ico" aria-hidden="true" title={day ? x("Siang", "Day") : x(`Bulan ${pct}% terang`, `Moon ${pct}% lit`)}>
        {day ? <SunIcon h={t.h} /> : <PhaseIcon ms={t.ms} />}
      </span>
    </div>
  );
}
