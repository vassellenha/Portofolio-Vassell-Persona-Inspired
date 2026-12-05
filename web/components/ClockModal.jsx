"use client";
// Jam menara diperbesar. Pengunjung bisa memutar jarum (tombol jam/menit) dan menyimpan waktu situs.
// Waktu situs = WIB + selisih; kalau diatur ke 00:00-00:59, situs masuk Dark Hour (DarkHour.jsx).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getOffset, setOffset, siteNow } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

const pad = (n) => String(n).padStart(2, "0");

// Pemilih waktu ala menu P3R: dua kolom angka besar (jam & menit), kolom aktif = sorot putih bertepi merah,
// chevron atas/bawah, keyboard ← → pilih kolom, ↑ ↓ ubah nilai. Jarum menit di muka jam juga bisa diseret.
function Spin({ label, value, on, onPick, up, down, upL, downL }) {
  return (
    <div className={`clk-spin ${on ? "on" : ""}`} onPointerDown={onPick}>
      <button type="button" className="clk-sv" onClick={up} aria-label={upL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15l8-8 8 8" /></svg>
      </button>
      <b className="clk-sval" key={value}>{pad(value)}</b>
      <button type="button" className="clk-sv" onClick={down} aria-label={downL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8 8 8-8" /></svg>
      </button>
      <small>{label}</small>
    </div>
  );
}

export default function ClockModal({ onClose }) {
  const x = useX();
  const [off, setOff] = useState(getOffset());
  const [closing, setClosing] = useState(false);
  const box = useRef(null);
  const t = siteNow(off);
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, 260);
  };
  useEffect(() => {
    box.current?.querySelector("button")?.focus();
    const k = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const nudge = (min) => {
    playSfx("move");
    setOff((o) => o + min);
  };
  const apply = () => {
    playSfx(t.h === 0 ? "secret" : "click");
    setOffset(off);
    close();
  };
  const reset = () => {
    playSfx("click");
    setOff(0);
    setOffset(0);
    close();
  };
  const [col, setCol] = useState(0); // 0 = jam, 1 = menit
  const face = useRef(null);
  const drag = (e) => {
    // seret jarum menit: sudut pointer terhadap pusat jam -> menit (bulat ke 5)
    const r = face.current?.getBoundingClientRect();
    if (!r) return;
    const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2)));
    const target = (Math.round(((((a * 180) / Math.PI + 360) % 360) / 6) / 5) * 5) % 60;
    const diff = target - t.mi;
    if (diff) setOff((o) => o + diff);
  };
  useEffect(() => {
    const k = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        setCol((c) => 1 - c);
        playSfx("move");
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        nudge((e.key === "ArrowUp" ? 1 : -1) * (col === 0 ? 60 : 5));
      } else if (e.key === "Enter" && e.target.tagName !== "BUTTON") apply();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  return createPortal(
    <div className={`clk-ov ${closing ? "is-out" : ""}`} role="dialog" aria-modal="true" aria-label={x("Jam menara", "Tower clock")} onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} className={`clk-box ${t.h === 0 ? "is-dh" : ""}`}>
        <span className="clk-ghost" aria-hidden="true">CLOCK</span>
        <div className="clk-left">
          <svg ref={face} viewBox="0 0 300 300" className="clk-face" aria-hidden="true" onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drag(e); }} onPointerMove={(e) => e.buttons && drag(e)}>
            <circle cx="150" cy="150" r="138" className="clk-ring" />
            <circle cx="150" cy="150" r="112" className="clk-ring is-thin" />
            {Array.from({ length: 60 }, (_, i) => (
              <path key={i} d={`M150 ${i % 5 ? 20 : 16}v${i % 5 ? 5 : 10}`} className="clk-tick" transform={`rotate(${i * 6} 150 150)`} />
            ))}
            {["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].map((n, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <text key={n} x={150 + Math.sin(a) * 92} y={150 - Math.cos(a) * 92} textAnchor="middle" dominantBaseline="central" className="clk-num">
                  {n}
                </text>
              );
            })}
            <path d="M150 150V84" className="clk-hand" transform={`rotate(${((t.h % 12) + t.mi / 60) * 30} 150 150)`} />
            <path d="M150 150V40" className="clk-hand is-min" transform={`rotate(${t.mi * 6} 150 150)`} />
            <circle cx="150" cy="150" r="7" className="clk-pin" />
          </svg>
        </div>
        <div className="clk-right">
          <p className="clk-kick">{x("JAM MENARA", "TOWER CLOCK")}</p>
          <div className="clk-spins">
            <Spin label={x("JAM", "HOUR")} value={t.h} on={col === 0} onPick={() => setCol(0)} up={() => nudge(60)} down={() => nudge(-60)} upL={x("Maju satu jam", "Forward one hour")} downL={x("Mundur satu jam", "Back one hour")} />
            <span className="clk-colon" aria-hidden="true">:</span>
            <Spin label={x("MENIT", "MIN")} value={t.mi} on={col === 1} onPick={() => setCol(1)} up={() => nudge(5)} down={() => nudge(-5)} upL={x("Maju lima menit", "Forward five minutes")} downL={x("Mundur lima menit", "Back five minutes")} />
          </div>
          <ul className="clk-cmds">
            <li><button type="button" className="clk-cmd" onClick={apply}><span>{x("Setel Jam", "Set Clock")}</span><em>ENTER</em></button></li>
            <li><button type="button" className="clk-cmd" onClick={reset}><span>{x("Kembalikan ke Waktu Sekarang", "Back to Real Time")}</span><em>WIB</em></button></li>
          </ul>
          <p className="clk-info"><span>Info</span>{x("Putar jarum menit atau pakai ↑ ↓. Jam menara ini mengikuti waktu Jakarta.", "Drag the minute hand or use ↑ ↓. This tower clock follows Jakarta time.")}</p>
        </div>
        <p className="clk-guide"><span>{x("Mau setel jam ke berapa?", "What time do you want to set?")}</span><small>Guide</small></p>
        <button type="button" className="clk-x" onClick={close} aria-label={x("Tutup", "Close")}>
          <kbd>Esc</kbd>
        </button>
      </div>
    </div>,
    document.body
  );
}
