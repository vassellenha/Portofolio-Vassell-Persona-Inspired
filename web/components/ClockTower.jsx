"use client";
// Menara jam di hero (ilustrasi sendiri): menara gotik ramping dengan muka jam angka Romawi.
// Jarumnya mengikuti jam situs (WIB + selisih yang diatur pengunjung). Muka jam bisa diklik:
// jam membesar (ClockModal) dan jarum bisa diatur, termasuk ke tengah malam untuk membuka Dark Hour.
import { useState } from "react";
import dynamic from "next/dynamic";
import { useSiteClock } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

const ClockModal = dynamic(() => import("./ClockModal"), { ssr: false });
const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
export const FACE = { cx: 100, cy: 168, r: 34 };

function Hands({ t, cx, cy, r }) {
  const h = t ? (t.h % 12) + t.mi / 60 : 0;
  const m = t ? t.mi : 0;
  return (
    <g strokeLinecap="round">
      <path d={`M${cx} ${cy}v${-r * 0.52}`} stroke="#0a1a4a" strokeWidth="3.6" transform={`rotate(${h * 30} ${cx} ${cy})`} />
      <path d={`M${cx} ${cy}v${-r * 0.8}`} stroke="#0a1a4a" strokeWidth="2.4" transform={`rotate(${m * 6} ${cx} ${cy})`} />
      <circle cx={cx} cy={cy} r="2.6" fill="#0a1a4a" />
    </g>
  );
}

export function ClockFace({ t, cx = FACE.cx, cy = FACE.cy, r = FACE.r, big = false }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 4} fill="#0b3399" />
      <circle cx={cx} cy={cy} r={r} fill="#eaf6ff" stroke="#7fd0ff" strokeWidth={big ? 1.5 : 2} />
      {ROMAN.map((n, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return big ? (
          <text key={n} x={cx + Math.sin(a) * r * 0.78} y={cy - Math.cos(a) * r * 0.78} fontSize={r * 0.17} textAnchor="middle" dominantBaseline="central" fill="#0a1a4a" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">
            {n}
          </text>
        ) : (
          <path key={n} d={`M${cx + Math.sin(a) * r * 0.82} ${cy - Math.cos(a) * r * 0.82}L${cx + Math.sin(a) * r * 0.95} ${cy - Math.cos(a) * r * 0.95}`} stroke="#0a1a4a" strokeWidth={i % 3 ? 1.4 : 2.6} />
        );
      })}
      <Hands t={t} cx={cx} cy={cy} r={r} />
    </g>
  );
}

export default function ClockTower() {
  const t = useSiteClock();
  const x = useX();
  const [open, setOpen] = useState(false);
  const show = () => {
    playSfx("open");
    setOpen(true);
  };
  return (
    <>
      <div aria-hidden="true" className="p3-tower text-[#0b3399]">
        <svg viewBox="0 0 200 520" className="h-full w-full" preserveAspectRatio="xMidYMax meet">
          <g fill="currentColor">
            {/* jarum & atap runcing */}
            <path d="M100 0 L104 70 L96 70 Z" />
            <path d="M78 122 L100 62 L122 122 Z" />
            <path d="M70 122 h60 v8 h-60z" />
            {/* menara jam */}
            <path d="M74 130 h52 v86 h-52z" />
            {/* pinakel samping */}
            <path d="M70 130 l4 -20 l4 20z M122 130 l4 -20 l4 20z" />
            {/* badan menara melebar ke bawah */}
            <path d="M68 216 h64 l6 300 h-76z" />
            <path d="M58 300 h84 v10 h-84z M54 410 h92 v10 h-92z" />
            <rect x="50" y="500" width="100" height="20" />
          </g>
          {/* jendela lengkung bercahaya */}
          <g fill="#7fd0ff" opacity=".75">
            {[240, 270, 330, 360, 430, 460].map((y, i) => (
              <path key={y} d={`M${i % 2 ? 104 : 88} ${y + 18}v-12a4 4 0 0 1 8 0v12z`} opacity={i === 3 ? 0.25 : 1} />
            ))}
          </g>
          <g className="p3-clock-glow">
            <ClockFace t={t} />
          </g>
        </svg>
      </div>
      {/* lapisan klik: kotak & transform sama persis dengan menara, hanya muka jam yang bisa diklik */}
      <div className="p3-tower p3-clockhit">
        <svg viewBox="0 0 200 520" className="h-full w-full" preserveAspectRatio="xMidYMax meet">
          <circle
            cx={FACE.cx}
            cy={FACE.cy}
            r={FACE.r + 8}
            className="p3-clockhit-c"
            role="button"
            tabIndex={0}
            aria-label={x("Buka jam menara dan atur waktunya", "Open the tower clock and set the time")}
            onClick={show}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), show())}
          />
        </svg>
      </div>
      {open && <ClockModal onClose={() => setOpen(false)} />}
    </>
  );
}
