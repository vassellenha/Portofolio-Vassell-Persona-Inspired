"use client";
// Jam menara diperbesar. Pengunjung memutar jarum (bebas berputar, melewati XII = jam ikut maju/mundur)
// atau memakai kolom JAM : MENIT, lalu menyimpan waktu situs (WIB + selisih).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getOffset, setOffset, siteNow } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

const pad = (n) => String(n).padStart(2, "0");

function Spin({ label, value, on, onPick, up, down, upL, downL }) {
  return (
    <div className={`clk-spin ${on ? "on" : ""}`} onPointerDown={onPick}>
      <button type="button" tabIndex={-1} className="clk-sv" onClick={up} aria-label={upL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15l8-8 8 8" /></svg>
      </button>
      <b className="clk-sval" key={value}>{pad(value)}</b>
      <button type="button" tabIndex={-1} className="clk-sv" onClick={down} aria-label={downL}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8 8 8-8" /></svg>
      </button>
      <small>{label}</small>
    </div>
  );
}

// sudut pointer (derajat, 0 = arah XII, searah jarum jam) terhadap pusat elemen
function angleOf(e, el) {
  const r = el.getBoundingClientRect();
  return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
}

export default function ClockModal({ onClose }) {
  const x = useX();
  const [off, setOff] = useState(getOffset());
  const [closing, setClosing] = useState(false);
  const [col, setCol] = useState(0); // 0 = jam, 1 = menit
  const [dragging, setDragging] = useState(false);
  const box = useRef(null);
  const face = useRef(null);
  const spin = useRef({ last: 0, acc: 0 });
  // dikunci saat modal dibuka: hijau hanya bila situs memang sedang Dark Hour (bukan bocoran saat memilih 00)
  const [dh] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("darkhour"));
  const [base] = useState(() => {
    const n = siteNow(0);
    return n.h * 60 + n.mi; // menit sejak tengah malam (WIB) saat modal dibuka
  });
  const t = siteNow(off);
  const total = base + off; // tidak dimodulo: jarum berputar terus tanpa melompat balik di XII

  const done = useRef(false);
  const close = () => {
    if (done.current) return;
    done.current = true;
    setClosing(true);
    setTimeout(onClose, 260);
  };
  const nudge = (min) => {
    playSfx("move");
    setOff((o) => o + min);
  };
  const apply = () => {
    if (done.current) return;
    playSfx("click");
    setOffset(off);
    close();
  };
  const reset = () => {
    if (done.current) return;
    playSfx("click");
    setOff(0);
    setOffset(0);
    close();
  };

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    window.dispatchEvent(new Event("p3:clock-open"));
  }, []);

  // satu penangan keyboard (fase capture) supaya Enter selalu = Setel, bukan menekan tombol yang sedang fokus
  useEffect(() => {
    const k = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "Enter") {
        if (e.target.closest?.("[data-clk-own]")) return; // tombol "Sekarang" / tutup tetap bekerja normal
        e.preventDefault();
        e.stopPropagation();
        apply();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        setCol((c) => 1 - c);
        playSfx("move");
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        nudge((e.key === "ArrowUp" ? 1 : -1) * (col === 0 ? 60 : 5));
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  });

  // putar jarum: selisih sudut sejak gerakan terakhir -> menit (1 putaran = 60 menit), tanpa batas
  const down = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    spin.current = { last: angleOf(e, face.current), acc: 0 };
    setDragging(true);
  };
  const move = (e) => {
    if (!dragging) return;
    const a = angleOf(e, face.current);
    let d = a - spin.current.last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    spin.current.last = a;
    spin.current.acc += d / 6;
    const whole = Math.trunc(spin.current.acc);
    if (whole) {
      spin.current.acc -= whole;
      setOff((o) => o + whole);
      if (Math.abs(whole) >= 1 && ((t.mi + whole) % 5 === 0)) playSfx("move");
    }
  };
  const up = () => setDragging(false);

  const rot = (deg) => ({ transform: `rotate(${deg}deg)`, transformOrigin: "150px 150px" });

  return createPortal(
    <div className={`clk-ov ${closing ? "is-out" : ""}`} role="dialog" aria-modal="true" aria-label={x("Jam menara", "Tower clock")} onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} tabIndex={-1} className={`clk-box ${dh ? "is-dh" : ""} ${dragging ? "is-drag" : ""}`}>
        <div className="clk-left">
          <svg ref={face} viewBox="0 0 300 300" className="clk-face" role="slider" aria-label={x("Putar jarum", "Turn the hand")} aria-valuetext={`${pad(t.h)}:${pad(t.mi)}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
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
            <path d="M150 150V84" className="clk-hand" style={rot(total / 2)} />
            <path d="M150 150V40" className="clk-hand is-min" style={rot(total * 6)} />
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
            <li><button type="button" className="clk-cmd" onClick={apply}><span>{x("Setel", "Set")}</span><em>ENTER</em></button></li>
            <li><button type="button" data-clk-own className="clk-cmd" onClick={reset}><span>{x("Waktu Sekarang", "Real Time")}</span><em>WIB</em></button></li>
          </ul>
        </div>
        <button type="button" data-clk-own className="clk-x" onClick={close} aria-label={x("Tutup", "Close")}>
          <kbd>Esc</kbd>
        </button>
      </div>
    </div>,
    document.body
  );
}
