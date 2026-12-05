"use client";
// Social Stats ala Persona 3 Reload: tiga lingkaran biru transparan yang saling overlap (slot Charm / Courage /
// Academics di game), segitiga putih ber-efek pecah warna di tengah, angka italic besar + pil hitam berisi judul rank.
// Isinya kompetensi kerja (Collaboration / Delivery / Engineering) dengan bukti dari pengalaman nyata (profile.json).
// Rank 1..max (bawaan 6, seperti P3R). Gerak: lingkaran naik seperti gelembung, cincin beriak seperti air,
// cincin progres terisi sampai rank, segitiga berputar masuk, angka menghitung naik. Reduced Motion = langsung tampil.
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import T, { L, ax } from "./T";

// slot P3R berurutan seperti data: atas (Charm), kiri (Courage), kanan (Academics, aksen emas)
const SLOT = [
  { cx: 322, cy: 182, fill: "#78dcff", tone: "#5ee7ff", lab: { left: "47%", top: "6%" }, flip: false },
  { cx: 222, cy: 352, fill: "#4a8dff", tone: "#8fb8ff", lab: { left: "-2%", top: "52%" }, flip: true },
  { cx: 410, cy: 370, fill: "#2346ff", tone: "#ffd84a", lab: { left: "47%", top: "62%" }, flip: false, gold: true },
];
const R = 122; // radius lingkaran di viewBox 600x560
const RP = R + 13; // cincin progres
const CIRC = 2 * Math.PI * RP;
// segitiga tengah (titik pusat irisan ketiga lingkaran)
const TRI = "0,-52 45,26 -45,26";

export default function SocialStats({ stats = [] }) {
  const list = stats.slice(0, 3);
  const [sel, setSel] = useState(list.length - 1); // mulai dari Engineering (slot emas)
  const [k, setK] = useState(0); // progres animasi masuk 0..1 (angka & cincin)
  const [inView, setIn] = useState(false);
  const [ripple, setRipple] = useState(0); // remount riak saat stat dipilih
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (prefersReduced()) {
      setIn(true);
      setK(1);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setIn(true);
        const t0 = performance.now() + 650; // mulai menghitung saat gelembung mendarat
        const step = (now) => {
          const u = Math.max(0, Math.min(1, (now - t0) / 900));
          setK(1 - Math.pow(1 - u, 3));
          if (u < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!list.length) return null;
  const pick = (i, sfx = "click") => {
    if (i === sel) return;
    setSel(i);
    setRipple((r) => r + 1);
    if (sfx) playSfx(sfx);
  };
  const cur = list[sel];
  const max = cur.max ?? 6;

  return (
    <div className={`ss3${inView ? " is-in" : ""}`} ref={box}>
      <div className="ss3-stage">
        <p className="ss3-h" aria-hidden="true">
          SOCIAL
          <br />
          STATS
        </p>
        <svg viewBox="0 0 600 560" className="ss3-svg" aria-hidden="true" focusable="false">
          {/* cincin luar tipis (dekor) + cincin progres rank */}
          {list.map((s, i) => {
            const p = SLOT[i];
            const m = s.max ?? 6;
            const on = (Math.min(m, s.level) / m) * k;
            return (
              <g key={`r${s.key}`} className={`ss3-rings${i === sel ? " is-on" : ""}`}>
                <circle cx={p.cx} cy={p.cy} r={R + 27} className="ss3-ring-o" />
                <circle cx={p.cx} cy={p.cy} r={RP} className="ss3-ring-t" />
                <circle
                  cx={p.cx}
                  cy={p.cy}
                  r={RP}
                  className="ss3-ring-p"
                  style={{ stroke: p.tone, strokeDasharray: CIRC, strokeDashoffset: CIRC * (1 - on) }}
                  transform={`rotate(-90 ${p.cx} ${p.cy})`}
                />
              </g>
            );
          })}
          {/* tiga lingkaran (blend screen: irisan jadi lebih terang seperti di game) */}
          <g className="ss3-blend">
            {list.map((s, i) => {
              const p = SLOT[i];
              return (
                <g key={s.key} className={`ss3-c${i === sel ? " is-on" : ""}`} style={{ "--d": `${i * 90}ms`, transformOrigin: `${p.cx}px ${p.cy}px` }}>
                  <circle cx={p.cx} cy={p.cy} r={R} fill={p.fill} onClick={() => pick(i)} />
                </g>
              );
            })}
          </g>
          {/* riak air: dua gelombang dari lingkaran terpilih */}
          {inView ? (
            <g key={`rp${ripple}`} className="ss3-ripple" style={{ transformOrigin: `${SLOT[sel].cx}px ${SLOT[sel].cy}px` }}>
              <circle cx={SLOT[sel].cx} cy={SLOT[sel].cy} r={R} />
              <circle cx={SLOT[sel].cx} cy={SLOT[sel].cy} r={R} />
            </g>
          ) : null}
          {/* segitiga tengah ber-efek pecah warna (cyan / magenta menyatu saat masuk) */}
          <g transform="translate(318 300)">
            <g className="ss3-tri">
              <polygon points={TRI} className="ss3-tri-m" />
              <polygon points={TRI} className="ss3-tri-c" />
              <polygon points={TRI} className="ss3-tri-w" />
            </g>
          </g>
        </svg>

        {/* tombol segitiga: pindah ke stat berikutnya */}
        <button type="button" className="ss3-core" onClick={() => pick((sel + 1) % list.length, "move")} {...ax("Lihat stat berikutnya", "View the next stat")} />

        {list.map((s, i) => {
          const p = SLOT[i];
          const m = s.max ?? 6;
          const lv = Math.round(Math.min(m, s.level) * k) || (k > 0 ? 1 : 0);
          const rankId = s.rank ?? s.ranks?.[s.level - 1] ?? "";
          const rankEn = s.en?.rank ?? s.en?.ranks?.[s.level - 1] ?? rankId;
          return (
            <button
              key={s.key}
              type="button"
              className={`ss3-lab${p.flip ? " is-flip" : ""}${p.gold ? " is-gold" : ""}${i === sel ? " is-on" : ""}`}
              style={{ left: p.lab.left, top: p.lab.top, "--d": `${380 + i * 110}ms` }}
              onClick={() => pick(i)}
              onMouseEnter={() => pick(i, "move")}
              onFocus={() => pick(i, null)}
              aria-pressed={sel === i}
              {...ax(`${s.key}, rank ${s.level} dari ${m}, ${rankId}`, `${s.en?.key ?? s.key}, rank ${s.level} of ${m}, ${rankEn}`)}
            >
              <span className="ss3-top">
                <span className="ss3-n">{inView ? lv : s.level}</span>
                <span className="ss3-k">
                  <L o={s} k="key" />
                </span>
              </span>
              {s.level >= m ? <span className="ss3-max">MAX</span> : null}
              <span className="ss3-pill">
                <i aria-hidden="true" />
                <T id={rankId} en={rankEn} />
              </span>
            </button>
          );
        })}
      </div>

      {/* bukti: pengalaman nyata untuk stat yang dipilih */}
      <div className="ss3-ev" role="status" aria-live="polite" style={{ "--tone": SLOT[sel].tone }}>
        <p className="ss3-ev-h" key={`h${sel}`}>
          <b>
            <L o={cur} k="key" />
          </b>
          <span className="ss3-ev-rk">
            RANK {cur.level}
            <small>/{max}</small>
          </span>
          <span className="ss3-pips" aria-hidden="true">
            {Array.from({ length: max }, (_, n) => (
              <i key={n} className={n < cur.level ? "on" : ""} />
            ))}
          </span>
        </p>
        <ul className="ss3-ev-l" key={`l${sel}`}>
          {(cur.evidence ?? []).map((ev, n) => (
            <li key={n} style={{ "--n": n }}>
              <T id={ev} en={cur.en?.evidence?.[n] ?? ev} />
            </li>
          ))}
        </ul>
        <p className="ss3-ev-tip" aria-hidden="true">
          <T k="ss.tip" />
        </p>
      </div>
    </div>
  );
}
