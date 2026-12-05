"use client";
// "Masuk Tartarus": fitur khusus Dark Hour. Proyek ditampilkan sebagai lantai Tartarus.
// Rujukan P3R (desain & gambar sendiri):
//  - layar SELECT TERMINAL di access point: daftar lantai, baris terpilih putih, "Nth Block" + nama blok vertikal raksasa;
//  - 6 blok Tartarus dengan suasana warna berbeda (Thebel hijau, Arqa ungu, Yabbashah teal, Tziah emas,
//    Harabah merah neon, Adamah putih);
//  - lantai kotak-kotak, lingkaran access point, Shadow bertopeng, dan layar ANALYSIS milik Fuuka.
// Setiap proyek = satu lantai: Shadow-nya bisa "dianalisis" (stack, peran, ringkasan, tautan demo/kode).
import { useEffect, useMemo, useRef, useState } from "react";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";
import { TECH_ICONS } from "../lib/techIcons";
import heists from "../data/heists.json";

const BLOCKS = [
  { name: "THEBEL", floor: 5, ord: "1st", c: "#1aff66", d: "#062615", t1: "#0d3a22", t2: "#8ff0b8", id: "Taman yang terlupakan", en: "The forgotten garden" },
  { name: "ARQA", floor: 28, ord: "2nd", c: "#b77bff", d: "#160a2a", t1: "#25113f", t2: "#d6bfff", id: "Taman wajah-wajah", en: "Garden of visages" },
  { name: "YABBASHAH", floor: 77, ord: "3rd", c: "#3fe0ff", d: "#031c26", t1: "#0a2f40", t2: "#a6ecff", id: "Lorong masa depan", en: "Halls of the future" },
  { name: "TZIAH", floor: 125, ord: "4th", c: "#ffcc33", d: "#211703", t1: "#3a2806", t2: "#ffe7a1", id: "Istana emas", en: "The gilded palace" },
  { name: "HARABAH", floor: 180, ord: "5th", c: "#ff3b6b", d: "#25040f", t1: "#4a0a1e", t2: "#ffd23f", id: "Panggung neon", en: "The neon stage" },
  { name: "ADAMAH", floor: 236, ord: "6th", c: "#e9f0f7", d: "#171b22", t1: "#353d4a", t2: "#f1f5f9", id: "Taman putih", en: "The white garden" },
];

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const LOGO = { nextjs: "nextdotjs", react: "react", reactjs: "react", tailwindcss: "tailwindcss", javascript: "javascript", html: "html5", express: "express", laravel: "laravel", vercel: "vercel", nodejs: "nodedotjs", figma: "figma", github: "github", git: "git" };

function Affinity({ name }) {
  const logo = TECH_ICONS[LOGO[norm(name)]];
  return (
    <li className="tq-aff">
      <span className="tq-aff-ico" aria-hidden="true">
        {logo ? (
          <svg viewBox="0 0 24 24"><path d={logo} /></svg>
        ) : (
          <svg viewBox="0 0 24 24" className="is-line"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5" /></svg>
        )}
      </span>
      <small>{name}</small>
    </li>
  );
}

// Shadow orisinal: tubuh hitam yang bergelombang (feTurbulence), sulur, dan topeng pucat bernomor lantai.
export function Shadow({ c, n, seed }) {
  const fid = `tq-wob-${seed}`;
  return (
    <svg className="tq-shadow" viewBox="0 0 240 260" aria-hidden="true">
      <defs>
        <filter id={fid} x="-20%" y="-20%" width="140%" height="140%">
          {/* noise statis: bentuk tetap organik tanpa berubah tiap frame (sebelumnya bikin bergetar) */}
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="16" />
        </filter>
        <radialGradient id={`${fid}-g`} cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#14201a" />
          <stop offset="1" stopColor="#020403" />
        </radialGradient>
      </defs>
      <g filter={`url(#${fid})`}>
        <g className="tq-tendrils" stroke="#030605" strokeWidth="9" strokeLinecap="round" fill="none">
          <path d="M80 170 C 60 200 40 205 30 230" />
          <path d="M100 178 C 95 210 80 225 82 250" />
          <path d="M140 178 C 148 210 165 222 160 250" />
          <path d="M162 168 C 185 195 205 200 214 228" />
          <path d="M70 120 C 40 110 25 90 10 96" />
          <path d="M170 118 C 200 108 215 88 232 94" />
        </g>
        <path d="M120 26 C 168 26 198 64 196 110 C 194 156 164 186 120 184 C 76 186 44 156 44 110 C 42 64 72 26 120 26Z" fill={`url(#${fid}-g)`} />
        <path d="M120 26 C 168 26 198 64 196 110 C 194 156 164 186 120 184 C 76 186 44 156 44 110 C 42 64 72 26 120 26Z" fill="none" stroke={c} strokeOpacity=".55" strokeWidth="2.5" />
      </g>
      {/* topeng: oval meruncing ke dagu, garis vertikal, lubang mata bercahaya, garis air mata */}
      <g className="tq-mask">
        <path d="M120 50 C 152 50 166 76 163 104 C 160 132 140 158 120 166 C 100 158 80 132 77 104 C 74 76 88 50 120 50Z" fill="#e9efeb" />
        <path d="M120 50 V 166" stroke="#0b1210" strokeWidth="1.6" opacity=".28" />
        <path d="M100 56 C 96 90 98 130 108 160 M140 56 C 144 90 142 130 132 160" stroke={c} strokeWidth="2.5" fill="none" opacity=".75" />
        <path d="M88 98 C 96 88 108 88 114 100 C 106 106 96 106 88 98Z" fill="#020403" />
        <path d="M126 100 C 132 88 144 88 152 98 C 144 106 134 106 126 100Z" fill="#020403" />
        <circle cx="102" cy="98" r="2.8" fill={c} className="tq-eye" />
        <circle cx="138" cy="98" r="2.8" fill={c} className="tq-eye" />
        <path d="M99 108 L 97 126 M141 108 L 143 126" stroke="#020403" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M112 142 H128" stroke="#020403" strokeWidth="2.4" strokeLinecap="round" />
        <text x="120" y="76" textAnchor="middle" className="tq-mask-n">{n}</text>
      </g>
    </svg>
  );
}

export default function TartarusMode({ onExit }) {
  const x = useX();
  const floors = useMemo(() => heists.slice(0, 6).map((h, i) => ({ h, b: BLOCKS[i % BLOCKS.length], i })), []);
  const [sel, setSel] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));
  const [tick, setTick] = useState(0); // memicu animasi pindah lantai
  const list = useRef(null);
  const cur = floors[sel];
  const { h, b } = cur;
  const en = h.en || {};

  const go = (i) => {
    const n = (i + floors.length) % floors.length;
    if (n === sel) return;
    playSfx("move");
    setSel(n);
    setTick((k) => k + 1);
    setSeen((s) => new Set(s).add(n));
  };

  useEffect(() => {
    const k = (e) => {
      if (document.querySelector(".clk-ov")) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        go(sel + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        go(sel - 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  // jaga lantai terpilih tetap terlihat di dalam daftar (tanpa menggulir halaman)
  useEffect(() => {
    const L = list.current;
    const it = L?.querySelector(".is-on");
    if (!L || !it) return;
    const b = it.closest("li") || it;
    L.scrollTo({ left: b.offsetLeft - (L.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - (L.clientHeight - b.offsetHeight) / 2, behavior: "smooth" });
  }, [sel]);

  const style = { "--bc": b.c, "--bd": b.d, "--t1": b.t1, "--t2": b.t2 };
  return (
    <div className="tq" style={style} role="region" aria-label={x("Tartarus: proyek per lantai", "Tartarus: projects by floor")}>
      <div className="tq-bg" aria-hidden="true">
        <div className="tq-floor" key={`f${tick}`}>
          <i />
        </div>
        <i className="tq-fog" />
        <span className="tq-vname">{b.name}</span>
      </div>

      <button type="button" className="tq-exit" onClick={onExit}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        {x("Keluar Tartarus", "Leave Tartarus")} <kbd>Esc</kbd>
      </button>

      {/* SELECT TERMINAL */}
      <nav className="tq-term" aria-label="Select terminal">
        <p className="tq-term-h">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l4 6h-3v4h-2V8H8z M5 14h14v3H5z M7 19h10v3H7z" /></svg>
          SELECT TERMINAL
        </p>
        <small className="tq-term-q">{x("Mau naik ke lantai berapa?", "Where do you want to go?")}</small>
        <ol ref={list} className="tq-list">
          {floors.map((f, i) => (
            <li key={f.h.code || i}>
              <button type="button" className={`tq-row ${i === sel ? "is-on" : ""}`} onClick={() => go(i)} aria-current={i === sel ? "true" : undefined} style={{ "--rc": f.b.c }}>
                <b>
                  {f.b.floor}
                  <i>F</i>
                </b>
                <span>{f.b.name}</span>
                {seen.has(i) && (
                  <svg viewBox="0 0 24 24" className="tq-chk" aria-label={x("sudah dikunjungi", "visited")}>
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ol>
        <p className="tq-keys" aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd> {x("pilih lantai", "choose floor")}
        </p>
      </nav>

      {/* blok + Shadow */}
      <section className="tq-stage" key={`s${tick}`}>
        <p className="tq-block">
          <b>{b.ord.replace(/\D/g, "")}</b>
          <sup>{b.ord.replace(/\d/g, "")}</sup>
          <span>
            Block
            <small>{x(b.id, b.en)}</small>
          </span>
        </p>
        <div className="tq-arena" aria-hidden="true">
          <svg className="tq-circle" viewBox="0 0 400 140">
            <ellipse cx="200" cy="70" rx="190" ry="60" />
            <ellipse cx="200" cy="70" rx="150" ry="46" className="is-in" />
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2;
              return <circle key={i} cx={200 + Math.cos(a) * 170} cy={70 + Math.sin(a) * 53} r="5" />;
            })}
          </svg>
          <Shadow c={b.c} n={String(b.floor)} seed={sel + 3} />
        </div>
        <p className="tq-floorpill">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v4h2v5h-2v11h-4V11H8V6h2z" /></svg>
          {b.name.charAt(0) + b.name.slice(1).toLowerCase()} {b.floor}F
        </p>
      </section>

      {/* ANALYSIS */}
      <article className="tq-ana" key={`a${tick}`} aria-live="polite">
        <header className="tq-ana-h">
          <span>ANALYSIS</span>
          <em>{h.code}</em>
        </header>
        <h2 className="tq-ana-name">{h.codename}</h2>
        <dl className="tq-ana-meta">
          <div>
            <dt>{x("Jenis", "Type")}</dt>
            <dd>{x(h.category, en.category || h.category)}</dd>
          </div>
          <div>
            <dt>{x("Periode", "Period")}</dt>
            <dd>{x(h.period, en.period || h.period)}</dd>
          </div>
          <div>
            <dt>{x("Peran", "Role")}</dt>
            <dd>{x(h.role, en.role || h.role)}</dd>
          </div>
        </dl>
        <p className="tq-ana-lbl">{x("Afinitas (stack)", "Affinities (stack)")}</p>
        <ul className="tq-affs">
          {(h.loot || []).slice(0, 7).map((t) => (
            <Affinity key={t} name={t} />
          ))}
        </ul>
        <p className="tq-ana-info">
          <span>Info</span>
          {x(h.target, en.target || h.target)}
        </p>
        <div className="tq-ana-act">
          {h.demo ? (
            <a href={h.demo} target="_blank" rel="noreferrer" className="tq-btn is-fill" onClick={() => playSfx("click")}>
              Live Demo
            </a>
          ) : (
            <span className="tq-btn is-off">{h.type === "internal" ? x("Sistem internal", "Internal system") : x("Demo segera", "Demo soon")}</span>
          )}
          {h.link && (
            <a href={h.link} target="_blank" rel="noreferrer" className="tq-btn is-line" onClick={() => playSfx("click")}>
              {x("Kode Sumber", "Source Code")}
            </a>
          )}
        </div>
      </article>
    </div>
  );
}
