// Latar Dark Hour: menara Tartarus (ilustrasi sendiri, dibuat prosedural) berdiri di tengah kota yang membeku,
// bulan purnama hijau pucat di belakangnya, awan hijau tebal, peti mati di jalan dan genangan merah.
// Rujukan suasana: layar luar Tartarus & Dark Hour P3R (langit hijau beracun, menara susunan gedung yang
// berpilin dengan bola cahaya cyan, siluet kota gelap). Semua bentuk di sini digambar dari kode.
import { memo } from "react";

// acak berbenih supaya bentuk menara sama setiap render (aman untuk SSR & hidrasi)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;

function buildTower() {
  const r = rng(11);
  const cx = 880;
  const base = 830;
  const top = 96;
  const blocks = []; // [x, y, w, h, roof] roof = tinggi atap segitiga (0 = datar)
  const struts = []; // penyangga miring / pipa
  const wins = [];
  const orbs = [];
  let y = base;
  while (y > top + 30) {
    const k = (base - y) / (base - top); // 0 bawah .. 1 atas
    const lean = Math.sin(k * 4.4 + 0.6) * 34 * k;
    const span = 300 * (1 - k) ** 0.9 + 34;
    const h = 22 + r() * 40 * (1 - k * 0.5);
    // tiap lantai = 2-4 gedung saling tumpuk dengan lebar & tinggi berbeda (kesan susunan sekolah yang berubah)
    const n = 2 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) {
      const w = span * (0.35 + r() * 0.55);
      const x = cx + lean - span / 2 + r() * (span - w);
      const hh = h * (0.7 + r() * 0.9);
      const roof = r() < 0.22 ? 8 + r() * 18 : 0;
      blocks.push([x, y - hh, w, hh, roof]);
      const cols = Math.floor(w / 30);
      for (let c = 0; c < cols; c++) if (r() < 0.22) wins.push([x + 7 + c * 30 + r() * 8, y - hh + 5 + r() * Math.max(2, hh - 14), 4 + r() * 4, 3 + r() * 4, r()]);
    }
    // jembatan / pipa yang mencuat miring dari sisi menara
    if (r() < 0.55) {
      const side = r() < 0.5 ? -1 : 1;
      const x0 = cx + lean + side * span * 0.42;
      const len = 40 + r() * 120 * (1 - k * 0.6);
      const dy = -10 - r() * 50;
      struts.push([x0, y - h * 0.5, x0 + side * len, y - h * 0.5 + dy, 3 + r() * 6]);
      if (r() < 0.6) blocks.push([side < 0 ? x0 - len - 14 : x0 + len - 6, y - h * 0.5 + dy - 26 - r() * 20, 20 + r() * 16, 30 + r() * 26, r() < 0.5 ? 10 : 0]);
    }
    if (r() < 0.38) orbs.push([cx + lean + (r() - 0.5) * span, y - h * r(), 3 + r() * 8 * (1 - k * 0.5), r()]);
    y -= h * 0.82;
  }
  // puncak bercabang: tiga menara runcing + antena
  const tx = cx + Math.sin(4.4 + 0.6) * 34;
  const spires = [
    `M${f(tx - 6)} ${top + 40}L${f(tx + 2)} ${top - 80}L${f(tx + 12)} ${top + 40}Z`,
    `M${f(tx - 34)} ${top + 70}L${f(tx - 26)} ${top - 20}L${f(tx - 16)} ${top + 70}Z`,
    `M${f(tx + 22)} ${top + 64}L${f(tx + 32)} ${top - 6}L${f(tx + 40)} ${top + 64}Z`,
  ];
  // pita spiral yang membelit menara
  const rings = Array.from({ length: 6 }, (_, j) => {
    const k = 0.08 + j * 0.15;
    const yy = base - k * (base - top);
    const rx = 300 * (1 - k) ** 0.9 * 0.62 + 46;
    return { cx: cx + Math.sin(k * 4.4 + 0.6) * 34 * k, cy: yy, rx, ry: 12 + 12 * (1 - k), rot: -10 + r() * 20 };
  });
  return { blocks, struts, wins, orbs, spires, rings, tx };
}

function buildCity() {
  const r = rng(21);
  const out = [];
  let x = -20;
  while (x < 1640) {
    const w = 40 + r() * 90;
    const h = 90 + r() * 230;
    out.push({ x, w, h, roof: r() < 0.3 ? 8 + r() * 20 : 0, win: Array.from({ length: Math.floor(r() * 5) }, () => ({ x: x + 8 + r() * (w - 16), y: 900 - h + 12 + r() * (h - 40), d: r() })) });
    x += w + r() * 8;
  }
  return out;
}

const TOWER = buildTower();
const CITY = buildCity();
const COFFINS = [140, 300, 520, 760, 1240, 1410, 1530];

function Tartarus() {
  return (
    <svg className="tt-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="tt-sky" cx="58%" cy="22%" r="85%">
          <stop offset="0" stopColor="#1d5a2c" />
          <stop offset=".35" stopColor="#0b2c18" />
          <stop offset=".7" stopColor="#06150c" />
          <stop offset="1" stopColor="#030806" />
        </radialGradient>
        <radialGradient id="tt-moon" cx="42%" cy="40%" r="62%">
          <stop offset="0" stopColor="#f4ffd2" />
          <stop offset=".45" stopColor="#d7ff8a" />
          <stop offset=".85" stopColor="#9be35a" />
          <stop offset="1" stopColor="#5fbf3a" />
        </radialGradient>
        <radialGradient id="tt-halo" cx="50%" cy="50%" r="50%">
          <stop offset=".42" stopColor="#c8ff7a" stopOpacity=".55" />
          <stop offset=".7" stopColor="#3cff7a" stopOpacity=".16" />
          <stop offset="1" stopColor="#1aff66" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tt-body" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0c2a18" />
          <stop offset="1" stopColor="#020a05" />
        </linearGradient>
        <linearGradient id="tt-ground" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#04100a" />
          <stop offset="1" stopColor="#010403" />
        </linearGradient>
        <filter id="tt-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="tt-soft"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="tt-rim" x="-20%" y="-10%" width="140%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d" />
          <feFlood floodColor="#2bff86" floodOpacity=".55" />
          <feComposite in2="d" operator="in" result="edge" />
          <feGaussianBlur in="edge" stdDeviation="3" result="glow" />
          <feMerge><feMergeNode in="glow" /><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <rect width="1600" height="900" fill="url(#tt-sky)" />

      {/* bulan purnama hijau pucat + halo */}
      <g className="tt-moon">
        <circle cx="1010" cy="205" r="330" fill="url(#tt-halo)" />
        <circle cx="1010" cy="205" r="165" fill="url(#tt-moon)" />
        <g fill="#7fc84a" opacity=".35">
          <circle cx="960" cy="165" r="26" />
          <circle cx="1050" cy="235" r="34" />
          <circle cx="995" cy="275" r="14" />
          <circle cx="1080" cy="145" r="12" />
          <circle cx="925" cy="237" r="18" />
        </g>
      </g>

      {/* awan hijau tebal, berlapis, bergeser pelan */}
      <g className="tt-clouds tt-c1" filter="url(#tt-soft)">
        <path d="M-100 210 C 150 150 300 260 520 200 S 900 130 1100 210 1500 150 1800 230 L 1800 330 C 1400 280 1200 360 900 300 S 400 340 -100 300Z" fill="#0f3b21" opacity=".75" />
      </g>
      <g className="tt-clouds tt-c2" filter="url(#tt-soft)">
        <path d="M-200 330 C 100 290 260 380 600 330 S 1000 260 1300 330 1600 300 1900 350 L 1900 430 C 1500 400 1300 450 900 410 S 300 450 -200 420Z" fill="#14502b" opacity=".55" />
        <path d="M900 250 C 1050 225 1180 280 1330 245 S 1600 230 1750 270 L 1750 300 C 1550 290 1400 320 1200 300 S 980 300 900 280Z" fill="#0a2817" opacity=".8" />
      </g>

      {/* menara Tartarus */}
      <g className="tt-tower">
        <g className="tt-rings-back">
          {TOWER.rings.map((g, j) => (
            <path key={j} d={`M${f(g.cx - g.rx)} ${f(g.cy)} A ${f(g.rx)} ${f(g.ry)} 0 0 1 ${f(g.cx + g.rx)} ${f(g.cy)}`} transform={`rotate(${f(g.rot)} ${f(g.cx)} ${f(g.cy)})`} />
          ))}
        </g>
        <ellipse cx={f(TOWER.tx)} cy="420" rx="260" ry="430" fill="#1aff66" opacity=".08" filter="url(#tt-soft)" />
        <g className="tt-body" fill="url(#tt-body)" filter="url(#tt-rim)">
          {TOWER.struts.map(([x1, y1, x2, y2, w], j) => (
            <path key={`s${j}`} d={`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`} strokeWidth={f(w)} className="tt-strut" />
          ))}
          {TOWER.blocks.map(([x, y, w, h, roof], j) => (
            <path key={j} d={`M${f(x)} ${f(y + h)}V${f(y)}${roof ? `L${f(x + w / 2)} ${f(y - roof)}` : ""}L${f(x + w)} ${f(y)}V${f(y + h)}Z`} />
          ))}
          {TOWER.spires.map((d, j) => (
            <path key={`p${j}`} d={d} />
          ))}
          <path d={`M${f(TOWER.tx + 2)} ${TOWER.blocks.length ? 16 : 0}v-30`} className="tt-strut" strokeWidth="2" />
        </g>
        <g className="tt-wins" filter="url(#tt-glow)">
          {TOWER.wins.map(([x, y, w, h, d], j) => (
            <rect key={j} x={f(x)} y={f(y)} width={f(w)} height={f(h)} style={{ animationDelay: `${f(d * 6)}s` }} className={d < 0.25 ? "is-blink" : ""} />
          ))}
        </g>
        <g className="tt-orbs" filter="url(#tt-glow)">
          {TOWER.orbs.map(([x, y, rr, d], j) => (
            <circle key={j} cx={f(x)} cy={f(y)} r={f(rr)} style={{ animationDelay: `${f(d * 4)}s` }} />
          ))}
        </g>
        <g className="tt-rings-front">
          {TOWER.rings.map((g, j) => (
            <path key={j} d={`M${f(g.cx - g.rx)} ${f(g.cy)} A ${f(g.rx)} ${f(g.ry)} 0 0 0 ${f(g.cx + g.rx)} ${f(g.cy)}`} transform={`rotate(${f(g.rot)} ${f(g.cx)} ${f(g.cy)})`} style={{ animationDelay: `${j * -0.7}s` }} />
          ))}
        </g>
      </g>

      {/* kabut di kaki menara */}
      <ellipse cx="880" cy="800" rx="520" ry="90" fill="#1aff66" opacity=".12" filter="url(#tt-soft)" className="tt-mist" />

      {/* kota yang membeku */}
      <g className="tt-city">
        {CITY.map((b, j) => (
          <g key={j}>
            <path d={`M${f(b.x)} 900V${f(900 - b.h + b.roof)}${b.roof ? `L${f(b.x + b.w / 2)} ${f(900 - b.h)}` : ""}L${f(b.x + b.w)} ${f(900 - b.h + b.roof)}V900Z`} />
            {b.win.map((w, k) => (
              <rect key={k} x={f(w.x)} y={f(w.y)} width="5" height="7" className="tt-cw" style={{ animationDelay: `${f(w.d * 8)}s` }} />
            ))}
          </g>
        ))}
      </g>

      {/* jalan: genangan merah + peti mati (orang yang "tertidur" selama Dark Hour) */}
      <rect y="842" width="1600" height="58" fill="url(#tt-ground)" />
      <g className="tt-blood">
        <ellipse cx="420" cy="872" rx="150" ry="10" />
        <ellipse cx="880" cy="884" rx="210" ry="9" />
        <ellipse cx="1350" cy="868" rx="120" ry="7" />
      </g>
      <g className="tt-coffins">
        {COFFINS.map((x, j) => {
          const s = j % 3 === 0 ? 1.25 : 1;
          return <path key={j} d={`M${x - 6 * s} 874L${x - 11 * s} ${874 - 36 * s}L${x - 7 * s} ${874 - 60 * s}H${x + 7 * s}L${x + 11 * s} ${874 - 36 * s}L${x + 6 * s} 874Z`} />;
        })}
      </g>
    </svg>
  );
}

export default memo(Tartarus);
