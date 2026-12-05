"use client";
// Jam menara diperbesar. Pengunjung bisa memutar jarum (tombol jam/menit) dan menyimpan waktu situs.
// Waktu situs = WIB + selisih; kalau diatur ke 00:00-00:59, situs masuk Dark Hour (DarkHour.jsx).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getOffset, setOffset, siteNow } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

const pad = (n) => String(n).padStart(2, "0");

function Row({ label, value, dec, inc, decL, incL }) {
  return (
    <div className="clk-row">
      <span className="clk-row-l">{label}</span>
      <button type="button" className="clk-chev" onClick={dec} aria-label={decL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" /></svg>
      </button>
      <b className="clk-row-v">{pad(value)}</b>
      <button type="button" className="clk-chev" onClick={inc} aria-label={incL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8" /></svg>
      </button>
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
  const toMidnight = () => {
    // geser ke 00:00 hari berikutnya dari waktu yang sedang tampil
    const mins = t.h * 60 + t.mi;
    nudge(24 * 60 - mins);
  };

  return createPortal(
    <div className={`clk-ov ${closing ? "is-out" : ""}`} role="dialog" aria-modal="true" aria-label={x("Jam menara", "Tower clock")} onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} className={`clk-box ${t.h === 0 ? "is-dh" : ""}`}>
        <span className="clk-ghost" aria-hidden="true">CLOCK</span>
        <div className="clk-left">
          <svg viewBox="0 0 300 300" className="clk-face" aria-hidden="true">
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
          <p className="clk-time">
            {pad(t.h)}
            <i>:</i>
            {pad(t.mi)}
          </p>
          <div className="clk-rows">
            <Row label={x("Jam", "Hour")} value={t.h} dec={() => nudge(-60)} inc={() => nudge(60)} decL={x("Mundur satu jam", "Back one hour")} incL={x("Maju satu jam", "Forward one hour")} />
            <Row label={x("Menit", "Minute")} value={t.mi} dec={() => nudge(-5)} inc={() => nudge(5)} decL={x("Mundur lima menit", "Back five minutes")} incL={x("Maju lima menit", "Forward five minutes")} />
          </div>
          <ul className="clk-cmds">
            <li><button type="button" className="clk-cmd" onClick={apply}><span>{x("Setel Jam", "Set Clock")}</span><em>OK</em></button></li>
            <li><button type="button" className="clk-cmd" onClick={toMidnight}><span>{x("Lompat ke 00:00", "Jump to 00:00")}</span><em>???</em></button></li>
            <li><button type="button" className="clk-cmd" onClick={reset}><span>{x("Waktu Sekarang", "Real Time")}</span><em>WIB</em></button></li>
          </ul>
          <p className="clk-info"><span>Info</span>{x("Konon ada satu jam tersembunyi di antara hari ini dan besok.", "They say there is a hidden hour between one day and the next.")}</p>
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
