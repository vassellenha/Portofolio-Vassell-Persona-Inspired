#!/usr/bin/env node
// Generator README bergaya Persona 3 Reload: README berisi gambar SVG animasi saja (tanpa teks Markdown).
//
//   npm run readme
//
// Sumber data: api/data/profile.json · api/data/heists.json · api/data/confidants.json · web/public/music/playlist.json
// Ilustrasi  : web/public/opening/menu-idle-poster.webp (OC tenggelam) · web/public/title/title-poster.webp (kelas bulan purnama)
// Hasil      : README.md · assets/*.svg
//
// Semua teks diubah menjadi path vektor dari font situs (Anton, Lato Black Italic; lisensi OFL, scripts/fonts),
// jadi tampil identik di GitHub tanpa memuat font. Animasi murni CSS + SMIL di dalam SVG (tanpa JavaScript).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let opentype;
try {
  opentype = (await import("opentype.js")).default;
} catch {
  console.error("opentype.js belum terpasang. Jalankan dulu:  npm install   (di root project)");
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const P = (...p) => path.join(ROOT, ...p);
const readJson = (rel, fb) => {
  try {
    return JSON.parse(fs.readFileSync(P(rel), "utf8"));
  } catch {
    return fb;
  }
};
const loadFont = (name) => {
  const b = fs.readFileSync(P("scripts/fonts", name));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const dataUri = (rel, mime) => {
  try {
    return `data:${mime};base64,${fs.readFileSync(P(rel)).toString("base64")}`;
  } catch {
    return null;
  }
};

/* ------------------------------------------------------------------ palet P3R */
const NAVY = "#030c2c";
const DEEP = "#061a44";
const BLUE = "#1766ff";
const MID = "#0b3fd6";
const CY = "#5fe3ff";
const WH = "#eef6ff";
const RED = "#ff2f55";
const GOLD = "#ffd84a";
const GRN = "#1aff66";

const FONT = {
  anton: loadFont("anton.ttf"),
  li: loadFont("lato-900-italic.ttf"),
  l9: loadFont("lato-900.ttf"),
  l7: loadFont("lato-700.ttf"),
};

/* ------------------------------------------------------------------ teks -> path vektor */
const r = (n) => Math.round(n * 10) / 10;
function text(font, str, size, { ls = 0, upper = false } = {}) {
  const f = FONT[font];
  const s = (upper ? String(str).toUpperCase() : String(str)).replaceAll("—", "-").replaceAll("–", "-");
  let x = 0;
  const parts = [];
  let bb = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  for (const ch of s) {
    const g = f.getPath(ch, x, 0, size);
    const b = g.getBoundingBox();
    if (ch !== " " && Number.isFinite(b.x1)) {
      bb = { x1: Math.min(bb.x1, b.x1), y1: Math.min(bb.y1, b.y1), x2: Math.max(bb.x2, b.x2), y2: Math.max(bb.y2, b.y2) };
      parts.push(g.toPathData(1));
    }
    x += f.getAdvanceWidth(ch, size) + ls * size;
  }
  if (!Number.isFinite(bb.x1)) bb = { x1: 0, y1: -size * 0.7, x2: 0, y2: 0 };
  return { d: parts.join(""), adv: x, bb, w: bb.x2 - bb.x1, h: bb.y2 - bb.y1 };
}
// teks dengan pojok kiri-atas bbox di (x,y)
const at = (t, x, y, fill, extra = "") => `<path d="${t.d}" fill="${fill}" transform="translate(${r(x - t.bb.x1)} ${r(y - t.bb.y1)})" ${extra}/>`;
// teks dengan baseline di (x,y)
const base = (t, x, y, fill, extra = "") => `<path d="${t.d}" fill="${fill}" transform="translate(${r(x)} ${r(y)})" ${extra}/>`;
// teks dipusatkan di (cx,cy)
const mid = (t, cx, cy, fill, extra = "") => `<path d="${t.d}" fill="${fill}" transform="translate(${r(cx - t.bb.x1 - t.w / 2)} ${r(cy - t.bb.y1 - t.h / 2)})" ${extra}/>`;
// teks rata kanan (bbox kanan di x)
const right = (t, x, y, fill, extra = "") => `<path d="${t.d}" fill="${fill}" transform="translate(${r(x - t.bb.x2)} ${r(y - t.bb.y1)})" ${extra}/>`;

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function svg({ w, h, title, css = "", defs = "", body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>${defs}</defs>
<style>
.fb{transform-box:fill-box;transform-origin:center}
${css}
</style>
${body}
</svg>
`;
}
const write = (name, content) => {
  fs.mkdirSync(P("assets"), { recursive: true });
  fs.writeFileSync(P("assets", name), content);
  console.log(`  assets/${name}  ${(content.length / 1024).toFixed(0)} KB`);
};

// gelembung naik + berkas cahaya (latar bawah air P3R)
function bubbles(w, h, n, seed, op = 0.55) {
  const R = rng(seed);
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = r(R() * w);
    const rr = r(2 + R() * 7);
    const d = r(7 + R() * 9);
    s += `<circle class="bub" cx="${x}" cy="${h + 20}" r="${rr}" fill="rgba(200,240,255,.08)" stroke="rgba(230,250,255,${op})" stroke-width="1.4" style="animation-duration:${d}s;animation-delay:${r(-R() * d)}s"/>`;
  }
  return s;
}
const BUB_CSS = (h) => `.bub{animation:bub linear infinite}@keyframes bub{to{transform:translate(0,-${h + 60}px)}}`;

// kupu-kupu biru P3R (sayap mengepak) di titik (0,0)
function butterfly(scale = 1, id = "bf") {
  const s = 18 * scale;
  const wing = (side) => `<g class="wing-${side}">
<path d="M0 -1 C ${s * 0.25 * side} ${-s * 0.6} ${s * 0.85 * side} ${-s * 1.3} ${s * 1.55 * side} ${-s * 1.18} C ${s * 1.78 * side} ${-s * 1.12} ${s * 1.7 * side} ${-s * 0.72} ${s * 1.48 * side} ${-s * 0.48} C ${s * 1.15 * side} ${-s * 0.12} ${s * 0.55 * side} ${s * 0.06} 0 ${s * 0.06}Z" fill="url(#${id}-g)" stroke="#0a2a9e" stroke-width="${r(s * 0.05)}"/>
<path d="M0 ${s * 0.06} C ${s * 0.6 * side} ${s * 0.02} ${s * 1.1 * side} ${s * 0.32} ${s * 1.0 * side} ${s * 0.78} C ${s * 0.95 * side} ${s * 1.05} ${s * 0.62 * side} ${s * 1.12} ${s * 0.42 * side} ${s * 0.98} L ${s * 0.36 * side} ${s * 1.42} L ${s * 0.24 * side} ${s * 0.94} C ${s * 0.12 * side} ${s * 0.66} ${s * 0.03 * side} ${s * 0.34} 0 ${s * 0.14}Z" fill="url(#${id}-g)" stroke="#0a2a9e" stroke-width="${r(s * 0.05)}"/>
<circle cx="${s * 1.42 * side}" cy="${-s}" r="${s * 0.07}" fill="#fff"/>
</g>`;
  return `<g filter="url(#${id}-glow)">${wing(-1)}${wing(1)}<ellipse cx="0" cy="${s * 0.18}" rx="${s * 0.06}" ry="${s * 0.42}" fill="#eafcff"/><circle cx="0" cy="${-s * 0.2}" r="${s * 0.08}" fill="#eafcff"/></g>`;
}
const BF_DEFS = (id = "bf") => `<radialGradient id="${id}-g" cx="15%" cy="40%" r="90%"><stop offset="0" stop-color="#f6fdff"/><stop offset=".35" stop-color="#8ce2ff"/><stop offset=".75" stop-color="#2a82ff"/><stop offset="1" stop-color="#0e2cbe"/></radialGradient>
<filter id="${id}-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const BF_CSS = `.wing-1,.wing--1{transform-box:view-box}
.wing--1{animation:flapL .34s ease-in-out infinite alternate;transform-origin:0 0}
.wing-1{animation:flapR .34s ease-in-out infinite alternate;transform-origin:0 0}
@keyframes flapL{from{transform:scaleX(1)}to{transform:scaleX(.2)}}
@keyframes flapR{from{transform:scaleX(1)}to{transform:scaleX(.2)}}`;

// blok nama miring ala cut-in P3R
function slab({ x, y, w, h, fill, stroke = "", skew = -12, cls = "", style = "" }) {
  return `<g class="${cls}" style="${style}"><path d="M${r(x + h * Math.tan((-skew * Math.PI) / 180))} ${r(y)}H${r(x + w)}L${r(x + w - h * Math.tan((-skew * Math.PI) / 180))} ${r(y + h)}H${r(x)}Z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3"` : ""}/></g>`;
}

// angka tujuh segmen
const SEG = { a: "6,5 11,0 49,0 54,5 49,10 11,10", b: "55,6 60,11 60,44 55,49 50,44 50,11", c: "55,51 60,56 60,89 55,94 50,89 50,56", d: "6,95 11,90 49,90 54,95 49,100 11,100", e: "5,51 10,56 10,89 5,94 0,89 0,56", f: "5,6 10,11 10,44 5,49 0,44 0,11", g: "6,50 11,45 49,45 54,50 49,55 11,55" };
const DIG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function seg(str, x, y, hgt, fill, extra = "") {
  const k = hgt / 100;
  let cx = 0;
  let out = "";
  for (const ch of str) {
    if (ch === ":") {
      out += `<rect x="${r(cx + 4)}" y="26" width="10" height="10"/><rect x="${r(cx + 4)}" y="66" width="10" height="10"/>`;
      cx += 22;
      continue;
    }
    out += `<g transform="translate(${r(cx)} 0)">${(DIG[ch] || "").split("").map((s) => `<polygon points="${SEG[s]}"/>`).join("")}</g>`;
    cx += 74;
  }
  return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(k * 100) / 100}) skewX(-8)" fill="${fill}" ${extra}>${out}</g>`;
}

// ikon bulan (fase) r=jari-jari, lit 0..1, waxing
function moonIcon(cx, cy, rad, lit, waxing, { ring = "#c9ced8", dark = "#3a3d47", light = "#f1f3f6" } = {}) {
  const k = Math.cos(lit * Math.PI);
  const rx = Math.abs(k) * rad;
  const sw = waxing ? 1 : 0;
  const sweep2 = k > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0;
  const d = `M${r(cx)} ${r(cy - rad)} A${rad} ${rad} 0 0 ${sw} ${r(cx)} ${r(cy + rad)} A${r(rx)} ${rad} 0 0 ${sweep2} ${r(cx)} ${r(cy - rad)}Z`;
  return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${dark}" stroke="${ring}" stroke-width="1.5"/>${lit > 0.02 ? `<path d="${d}" fill="${light}"/>` : ""}`;
}
const SYN = 29.530588853;
function moonAt(ms) {
  const ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = ((((ms - ref) / 86400000) % SYN) + SYN) % SYN;
  return { age, lit: (1 - Math.cos((2 * Math.PI * age) / SYN)) / 2, waxing: age < SYN / 2 };
}

/* ================================================================== DATA */
const profile = readJson("api/data/profile.json", readJson("web/data/profile.json", {}));
const heists = readJson("api/data/heists.json", []);
const confidants = readJson("api/data/confidants.json", []);
const playlist = readJson("web/public/music/playlist.json", { tracks: [] });
const LIVE = "https://vassellenha.vercel.app";
const EN = (o, k) => (o?.en && o.en[k]) || o?.[k];


// pecah teks jadi beberapa baris sesuai lebar
function wrap(font, str, size, maxW, opts) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && text(font, t, size, opts).w > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// latar biru bawah air P3R (gradien + garis diagonal + gelembung)
function waterBg(W, H, id, seed = 2, ghost = "") {
  const g = ghost ? text("anton", ghost, Math.min(260, H * 0.7)) : null;
  return {
    defs: `<radialGradient id="${id}-bg" cx="80%" cy="0%" r="120%"><stop offset="0" stop-color="${BLUE}"/><stop offset=".3" stop-color="${MID}"/><stop offset=".62" stop-color="#082a8f"/><stop offset="1" stop-color="${NAVY}"/></radialGradient>
<pattern id="${id}-ln" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><rect width="2" height="24" fill="#fff" opacity=".04"/></pattern>`,
    body: `<rect width="${W}" height="${H}" fill="url(#${id}-bg)"/><rect width="${W}" height="${H}" fill="url(#${id}-ln)"/>
${g ? `<g transform="translate(${r(W - g.w - 20)} ${r(H * 0.08)}) rotate(-5)" opacity=".08">${at(g, 0, 0, "#9fd0ff")}</g>` : ""}
${bubbles(W, H, 14, seed, 0.4)}`,
  };
}
const kick = (str, x, y, fill = CY, size = 15) => at(text("li", str, size, { ls: 0.24 }), x, y, fill);
function infoPill(x, y, str, w = 900) {
  const t = text("l9", "INFO", 11, { ls: 0.08 });
  const tx = text("li", str, 17);
  return `<rect x="${x}" y="${y}" width="${r(t.w + 16)}" height="22" rx="5" fill="${WH}"/>${mid(t, x + (t.w + 16) / 2, y + 11, NAVY)}${at(tx, x + t.w + 28, y + 2, CY)}`;
}

// ikon elemen sederhana per kategori (gaya ikon skill P3R)
const ELEM = [
  (x, y) => `<path d="M${x} ${y - 13}l11 13 -11 13 -11 -13z" fill="${CY}"/><path d="M${x} ${y - 6}l5 6 -5 6 -5 -6z" fill="#fff"/>`,
  (x, y) => `<rect x="${x - 12}" y="${y - 11}" width="24" height="9" rx="2" fill="${GOLD}"/><rect x="${x - 12}" y="${y + 2}" width="24" height="9" rx="2" fill="${GOLD}"/><circle cx="${x - 7}" cy="${y - 6.5}" r="1.8" fill="${NAVY}"/><circle cx="${x - 7}" cy="${y + 6.5}" r="1.8" fill="${NAVY}"/>`,
  (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#ff9fbf" stroke-width="4"/><path d="M${x - 15} ${y + 13}l10 -10" stroke="#ff9fbf" stroke-width="5" stroke-linecap="round"/>`,
  (x, y) => `<path d="M${x} ${y - 14}l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#c9a3ff"/>`,
];
/* ================================================================== P3R UI KIT */
// huruf miring ala menu P3R (Anton dimiringkan)
const sk = (t, x, y, fill, extra = "", s = -12) =>
  `<g transform="translate(${r(x)} ${r(y)}) skewX(${s})"><path d="${t.d}" fill="${fill}" transform="translate(${r(-t.bb.x1)} ${r(-t.bb.y1)})" ${extra}/></g>`;
// tombol bulat (A) (B) ala prompt P3R
function keyCap(x, cy, letter) {
  const l = text("l9", letter, 11);
  return `<circle cx="${r(x + 9)}" cy="${r(cy)}" r="8.5" fill="none" stroke="#fff" stroke-width="1.6"/>${mid(l, x + 9, cy, "#fff")}`;
}
// prompt panduan kanan bawah: "Use a Skill" + garis + (A) Confirm (B) Close
function guide(W, y, msg, sub = "Command", keys = [["A", "Confirm"], ["B", "Close"]]) {
  const m = text("li", msg, 23);
  const sb = text("li", sub, 10);
  const x0 = W - 36 - m.w;
  let k = "";
  let kx = W - 30;
  const parts = keys.map(([a, lbl]) => [a, text("li", lbl, 15)]);
  for (let i = parts.length - 1; i >= 0; i--) {
    const [a, lt] = parts[i];
    kx -= lt.w;
    k = `${at(lt, kx, y + m.h + 20, "#fff")}${keyCap(kx - 22, y + m.h + 20 + lt.h / 2, a)}` + k;
    kx -= 34;
  }
  return `<g>${at(m, x0, y, "#fff")}<rect x="${r(x0 - 20)}" y="${r(y + m.h + 7)}" width="${r(W - x0 + 20)}" height="1.6" fill="#fff"/>${at(sb, x0 - 18, y + m.h + 11, "#fff")}${k}</g>`;
}
// kata raksasa miring (latar, ala "SOCIAL LINK" / "ITEM")
function ghost(str, x, y, size, rot, fill = "#e8ecf3", shadow = "#0a1440") {
  const t = text("anton", str, size);
  return `<g transform="translate(${r(x)} ${r(y)}) rotate(${rot})">${sk(t, 10, 10, shadow, 'opacity=".55"')}${sk(t, 0, 0, fill)}</g>`;
}
// HUD tanggal pojok (ala field HUD P3R) + easter egg Dark Hour
const TODAY = new Date();
const WD2 = ["Su", "M", "Tu", "W", "Th", "F", "Sa"];
function hud(x, y, eggT, eggAt) {
  const m = moonAt(TODAY.getTime());
  const date = text("anton", `${TODAY.getMonth() + 1}/${TODAY.getDate()}`, 30);
  const wd = text("li", WD2[TODAY.getDay()], 15);
  const tod = text("li", "Late Night", 22);
  const dh = text("li", "Dark Hour", 22);
  const t0 = text("l9", "23:59", 11);
  const t1 = text("l9", "0:00", 11);
  const moon = (fill) => moonIcon(x + 150, y + 26, 13, Math.max(m.lit, 0.08), m.waxing, { ring: fill, dark: "#141621", light: fill });
  const block = (wedge, clock, word, mf) => `<path d="M${x - 90} 0H1200V${y + 104}L${x + 40} ${y + 86}Z" fill="${wedge}"/><path d="M${x + 40} ${y + 86}L1200 ${y + 104}" stroke="#fff" stroke-width="2"/>
${at(clock, x + 52, y + 2, "#fff")}${sk(date, x + 20, y + 14, "#fff")}${at(wd, x + 30 + date.w, y + 27, "#fff")}${moon(mf)}${right(word, x + 190, y + 58, "#fff")}`;
  const pre = r((eggAt / eggT) * 100);
  return `<style>.egg{opacity:0;animation:egg ${eggT}s infinite}.nog{animation:nog ${eggT}s infinite}
@keyframes egg{0%,${pre}%{opacity:0}${r(pre + 0.4)}%{opacity:1}${r(pre + 0.9)}%{opacity:.4}${r(pre + 1.2)}%{opacity:1}${r(pre + (2.6 / eggT) * 100)}%{opacity:1}${r(pre + (2.9 / eggT) * 100)}%,100%{opacity:0}}
@keyframes nog{0%,${pre}%{opacity:1}${r(pre + 0.4)}%{opacity:0}${r(pre + (2.9 / eggT) * 100)}%{opacity:0}${r(pre + (3.1 / eggT) * 100)}%,100%{opacity:1}}</style>
<g class="nog">${block("#1b3fc9", t0, tod, GOLD)}</g>
<g class="egg">${block("#0f8f45", t1, dh, "#d9ff8a")}</g>`;
}
// lapisan hijau tipis saat easter egg Dark Hour
const eggTint = (W, H) => `<g class="egg"><rect width="${W}" height="${H}" fill="#19c45a" opacity=".16"/><rect width="${W}" height="${H}" fill="url(#egg-v)"/></g>`;
const EGG_DEFS = `<radialGradient id="egg-v" cx="50%" cy="50%" r="75%"><stop offset=".55" stop-color="#021a0b" stop-opacity="0"/><stop offset="1" stop-color="#021a0b" stop-opacity=".7"/></radialGradient>`;
// selang waktu tampil: elemen ke-i dari n, masing-masing "step" detik
const windowCss = (cls, n, step, extra = "") => {
  const T = n * step;
  const a = r(((step - 0.06) / T) * 100);
  const b = r((step / T) * 100);
  return `.${cls}{opacity:0;animation:${cls} ${T}s infinite${extra}}@keyframes ${cls}{0%,${a}%{opacity:1}${b}%,100%{opacity:0}}`;
};

/* ================================================================== 1. HERO = MENU JEDA P3R */
function hero() {
  const W = 1200;
  const H = 675;
  const img = dataUri("web/public/opening/menu-idle-poster.webp", "image/webp");
  const items = [
    ["STATUS", "Check my social stats", 64, 18],
    ["SKILL", "See what I can use", 60, 52],
    ["QUEST", "Climb my projects in Tartarus", 66, 12],
    ["SOCIAL LINK", "Bonds that make me stronger", 56, 58],
    ["JUKEBOX", "Play the soundtrack", 60, 26],
    ["CALENDAR", "Check the days ahead", 58, 70],
    ["SYSTEM", "Visit the live site", 60, 40],
  ];
  const N = items.length;
  const STEP = 1.5;
  const GX = 610;
  const GY = 150;
  const GAP = 52;
  const ts = items.map(([w, , s]) => text("anton", w, s));
  let normal = "";
  let sel = "";
  let words = "";
  let guides = "";
  items.forEach(([w, g], i) => {
    const t = ts[i];
    const x = GX + items[i][3];
    const y = GY + i * GAP;
    normal += `${sk(t, x + 4, y + 4, NAVY, 'opacity=".55"')}${sk(t, x, y, "url(#hm-txt)")}`;
    const big = text("anton", w, items[i][2] * 1.12);
    const by = y - (big.h - t.h) / 2;
    const tw = big.w;
    const wedge = `M${r(x - 34)} ${r(by + big.h * 0.95)}L${r(x + tw + 70)} ${r(by - big.h * 0.32)}L${r(x + tw + 46)} ${r(by + big.h * 0.38)}L${r(x - 14)} ${r(by + big.h * 1.18)}Z`;
    sel += `<g class="hs" style="animation-delay:${r(i * STEP)}s"><g class="pop" style="animation-delay:${r(i * STEP)}s;transform-origin:${r(x + tw / 2)}px ${r(y + t.h / 2)}px">
<path d="${wedge}" fill="#000" transform="translate(6 6)" opacity=".35"/><path d="${wedge}" fill="${RED}"/>
${sk(big, x - 2, by, "#fff", 'stroke="#fff" stroke-width="6" stroke-linejoin="round"')}${sk(big, x - 2, by, "#07070d")}</g></g>`;
    const vw = text("anton", w, 210);
    words += `<g class="hs" style="animation-delay:${r(i * STEP)}s"><g transform="translate(92 ${-8}) rotate(90)">${at(vw, 0, 0, "#0b0b12")}</g></g>`;
    guides += `<g class="hs" style="animation-delay:${r(i * STEP)}s">${guide(W, H - 92, g)}</g>`;
  });
  // kotak nama ala "current wallet"
  const nm = text("anton", String(profile.name || "Vassell Enha Atthayya").toUpperCase(), 34, { ls: 0.02 });
  const rl = text("li", `${String(EN(profile, "title") || "Full Stack Developer").toLowerCase()}  ·  ${String(EN(profile, "university") || "").split(" - ")[0].toLowerCase()}`, 13);
  const bw = Math.max(nm.w + 14, rl.w) + 40;
  const css = `${BUB_CSS(H)}${BF_CSS}
.bg{animation:bgzoom 20s ease-in-out infinite alternate;transform-origin:20% 50%}
@keyframes bgzoom{to{transform:scale(1.05) translate(-6px,4px)}}
.caus{animation:caus 9s ease-in-out infinite alternate;mix-blend-mode:screen}
@keyframes caus{to{transform:translate(-60px,6px)}}
${windowCss("hs", N, STEP)}
.pop{animation:pop ${N * STEP}s infinite}
@keyframes pop{0%{transform:scale(.86) translateX(-14px)}${r((0.18 / (N * STEP)) * 100)}%,100%{transform:none}}
.mn{animation:mn .9s cubic-bezier(.2,.9,.2,1) both}
@keyframes mn{from{opacity:0;transform:translate(60px,-14px)}}
.strip{animation:strip .6s cubic-bezier(.2,.9,.2,1) both}
@keyframes strip{from{transform:translateX(-110px)}}`;
  const defs = `${BF_DEFS()}${EGG_DEFS}
<linearGradient id="hm-txt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fdff"/><stop offset=".5" stop-color="#9eeaff"/><stop offset="1" stop-color="#43b6ff"/></linearGradient>
<linearGradient id="hm-shade" x1="0" x2="1"><stop offset=".35" stop-color="${NAVY}" stop-opacity="0"/><stop offset="1" stop-color="${NAVY}" stop-opacity=".5"/></linearGradient>
<filter id="hm-blur"><feGaussianBlur stdDeviation="9"/></filter>`;
  const body = `<rect width="${W}" height="${H}" fill="${MID}"/>
${img ? `<g class="bg"><image href="${img}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/></g>` : ""}
<g class="caus" filter="url(#hm-blur)" opacity=".3">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${560 + i * 90}" cy="${30 + (i % 3) * 16}" rx="${50 + (i % 4) * 16}" ry="12" fill="#e9fcff"/>`).join("")}</g>
<rect width="${W}" height="${H}" fill="url(#hm-shade)"/>
${bubbles(W, H, 18, 4)}
<g class="strip"><rect x="0" y="0" width="92" height="${H}" fill="#fff"/>${words}<rect x="92" y="0" width="3" height="${H}" fill="#0b0b12"/></g>
<g transform="translate(118 26)"><rect x="5" y="5" width="${r(bw)}" height="70" fill="#0b0b12" opacity=".25"/><rect width="${r(bw)}" height="70" fill="#fff" stroke="#0b0b12" stroke-width="2"/>
${sk(nm, 20, 12, "#0b0b12")}${at(rl, 22, 50, "#0b0b12")}</g>
<g class="mn"><g transform="rotate(-11 ${GX + 200} ${GY + 180})">${normal}${sel}</g></g>
${hud(1000, 32, 30, 26)}
${guides}
<g>${butterfly(1.1)}<animateMotion dur="18s" repeatCount="indefinite" rotate="0" path="M 360 600 C 420 470 300 380 420 300 S 560 150 500 90 S 300 40 260 160 S 220 420 300 520 S 330 640 360 600 Z"/></g>
${eggTint(W, H)}`;
  write("hero.svg", svg({ w: W, h: H, title: `${profile.name} - ${profile.title}`, css, defs, body }));
}

/* ================================================================== 2. SOCIAL STATS (Venn P3R) */
function status() {
  const W = 1200;
  const H = 600;
  const stats = (profile.stats || []).slice(0, 3);
  const img = dataUri("web/public/title/classroom-poster.webp", "image/webp");
  const C = [
    { cx: 720, cy: 205, rr: 150, fill: "#4a95ff", side: "num-left" },
    { cx: 578, cy: 392, rr: 142, fill: "#2c66f5", side: "name-left" },
    { cx: 868, cy: 400, rr: 150, fill: "#1b3fd8", side: "num-left" },
  ];
  const STEP = 3;
  const T = stats.length * STEP;
  let circles = "";
  let labels = "";
  stats.forEach((st, i) => {
    const c = C[i];
    const name = text("li", String(EN(st, "key") || st.key), 38);
    const num = text("anton", String(st.level), 120);
    const rk = text("l7", String(EN(st, "rank") || st.rank), 15);
    circles += `<g class="cp" style="animation-delay:${r(0.15 + i * 0.15)}s;transform-origin:${c.cx}px ${c.cy}px"><circle cx="${c.cx}" cy="${c.cy}" r="${c.rr}" fill="${c.fill}" fill-opacity=".9"/>
<circle cx="${c.cx}" cy="${c.cy}" r="${c.rr - 18}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>
<circle cx="${c.cx}" cy="${c.cy}" r="${c.rr - 44}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="10"/></g>
<g class="ring" style="animation-delay:${r(i * STEP)}s;transform-origin:${c.cx}px ${c.cy}px"><circle cx="${c.cx}" cy="${c.cy}" r="${c.rr}" fill="none" stroke="#fff" stroke-width="5"/></g>`;
    // posisi label
    const lx = i === 1 ? c.cx - 120 : c.cx - 70;
    const ly = c.cy - 40;
    const lab = (numFill) => {
      if (i === 1) return `${sk(name, lx - 70, ly + 26, "#fff")}${sk(num, lx - 70 + name.w + 30, ly - 30, numFill)}`;
      return `${sk(num, lx, ly - 30, numFill)}${sk(name, lx + num.w + 8, ly + 6, "#fff")}`;
    };
    const barX = i === 1 ? lx - 30 : lx + 20;
    const bar = `<path d="M${barX + 12} ${ly + 66}H${barX + 230}L${barX + 218} ${ly + 90}H${barX}Z" fill="#06070c"/>${mid(rk, barX + 118, ly + 78, "#fff")}`;
    labels += `<g class="lb" style="animation-delay:${r(0.6 + i * 0.15)}s">${lab("#fff")}<g class="gold" style="animation-delay:${r(i * STEP)}s">${lab(GOLD)}</g>${bar}</g>`;
  });
  const ru = text("anton", "RANK UP!", 92);
  const ss = text("anton", "SOCIAL STATS", 46);
  const tri = `<polygon points="720,268 640,380 800,384" fill="#fff" fill-opacity=".42" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><polygon points="720,300 672,368 768,370" fill="#fff" fill-opacity=".25"/>`;
  const css = `
.cp{animation:cp .8s cubic-bezier(.2,1.3,.4,1) both}
@keyframes cp{from{transform:scale(0)}}
.lb{animation:lb .6s both}
@keyframes lb{from{opacity:0;transform:translateX(30px)}}
.tri{transform-origin:720px 340px;animation:tri 6s ease-in-out infinite alternate}
@keyframes tri{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.gold,.ring,.ru{opacity:0;animation:gold ${T}s infinite}
@keyframes gold{0%{opacity:0}${r((0.25 / T) * 100)}%,${r(((STEP - 0.4) / T) * 100)}%{opacity:1}${r((STEP / T) * 100)}%,100%{opacity:0}}
.ring{animation-name:ring}
@keyframes ring{0%{opacity:.9;transform:scale(1)}${r((1.2 / T) * 100)}%{opacity:0;transform:scale(1.25)}100%{opacity:0}}
.ru{animation:ru ${STEP}s infinite}
@keyframes ru{0%{opacity:0;transform:translateX(-40px)}12%,80%{opacity:1;transform:none}100%{opacity:0}}`;
  const defs = `<linearGradient id="st-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c303d"/><stop offset="1" stop-color="#12141b"/></linearGradient>`;
  const body = `<rect width="${W}" height="${H}" fill="url(#st-bg)"/>
${img ? `<image href="${img}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" opacity=".22"/>` : ""}
<rect width="${W}" height="${H}" fill="#12141b" opacity=".45"/>
<path d="M0 470L1200 140V250L0 580Z" fill="#fff" opacity=".04"/>
<g class="ru">${sk(ru, 50, 56, CY)}<path d="M${r(62 + ru.w)} 56l-22 ${r(ru.h)}h10l22 ${r(-ru.h)}zM${r(84 + ru.w)} 56l-22 ${r(ru.h)}h10l22 ${r(-ru.h)}z" fill="${CY}"/></g>
${sk(ss, 64, 70 + ru.h, "#fff")}
${circles}
<g class="tri">${tri}</g>
${labels}
${guide(W, H - 84, String(EN(profile, "university") || "Telkom University"), "Status", [["A", "Next"], ["B", "Back"]])}`;
  write("stats.svg", svg({ w: W, h: H, title: "Social stats: " + stats.map((s) => `${s.key} ${s.level}`).join(", "), css, defs, body }));
}

/* ================================================================== 3. SKILL (layar ITEM/SKILL P3R) */
const SKILL_INFO = {
  frontend: "Interfaces that move like a game menu.",
  backend: "APIs, data and the logic behind them.",
  tools: "What I build, ship and debug with.",
  domain: "Areas I have worked in for real projects.",
};
function skills() {
  const W = 1200;
  const H = 620;
  const groups = (profile.skills || []).slice(0, 5);
  const N = groups.length || 1;
  const PER = 0.75;
  const pageDur = groups.map((g) => Math.max(3, Math.min(6, (g.items || []).length)) * PER + 0.6);
  const starts = pageDur.reduce((a, d, i) => (a.push(i ? a[i - 1] + pageDur[i - 1] : 0), a), []);
  const T = pageDur.reduce((a, b) => a + b, 0);
  const pct = (sec) => r((sec / T) * 100);
  const img = dataUri("web/public/opening/menu-idle-poster.webp", "image/webp");
  const hd = text("anton", "SKILL", 150);
  // LB / RB
  const lb = text("anton", "LB", 58);
  const rb = text("anton", "RB", 58);
  const chev = (x, dir) => `<path d="M${x} 30l${-dir * 16} 22 ${dir * 16} 22" fill="none" stroke="${RED}" stroke-width="4"/>`;
  let pages = "";
  let cats = "";
  const rowsAt = (k) => [560 - k * 9, 150 + k * 50];
  groups.forEach((g, gi) => {
    const s0 = starts[gi];
    const items = (g.items || []).slice(0, 6);
    const n = Math.max(3, items.length);
    let rows = "";
    let sels = "";
    items.forEach((it, k) => {
      const [x, y] = rowsAt(k);
      const t = text("li", it, 28);
      const tag = `<path d="M${x + 10} ${y + 8}H${x + 78}L${x + 70} ${y + 36}H${x + 2}Z" fill="#0b1a66" stroke="${CY}" stroke-width="1.5"/><g transform="translate(${x + 40} ${y + 22}) scale(.62)">${ELEM[gi % ELEM.length](0, 0)}</g>`;
      rows += `${tag}${at(t, x + 94, y + 8, "#86e8ff")}`;
      sels += `<g class="rs" style="animation-delay:${r(s0 + k * PER)}s"><path d="M${x + 86} ${y + 2}H${x + 560}L${x + 552} ${y + 42}H${x + 78}Z" fill="#fff"/><rect x="${x + 86}" y="${y + 1}" width="474" height="3" fill="${RED}"/>${at(t, x + 94, y + 8, NAVY)}<path d="M${x + 60} ${y + 22}l-16 -9v18z" fill="#fff"/></g>`;
    });
    const info = text("l9", SKILL_INFO[String(g.group).toLowerCase()] || `Tools I use for ${g.group}.`, 18);
    pages += `<g class="pg" style="animation-delay:${r(s0)}s">${rows}${sels}
<g transform="translate(560 ${150 + 6 * 50 + 16})"><rect width="44" height="20" rx="10" fill="none" stroke="${CY}" stroke-width="1.5"/>${mid(text("l9", "Info", 11), 22, 10, CY)}${at(info, 56, 1, "#cdf4ff")}</g></g>`;
    const ct = text("l9", String(g.group), 17);
    let dots = "";
    groups.forEach((_, di) => (dots += di === gi ? `<circle cx="${960 + (di - (N - 1) / 2) * 16}" cy="70" r="5" fill="none" stroke="#111" stroke-width="2"/><circle cx="${960 + (di - (N - 1) / 2) * 16}" cy="70" r="2.4" fill="#111"/>` : `<circle cx="${960 + (di - (N - 1) / 2) * 16}" cy="70" r="3.4" fill="#111"/>`));
    cats += `<g class="pg" style="animation-delay:${r(s0)}s">${mid(ct, 960, 44, "#111")}${dots}</g>`;
  });
  // durasi per halaman beda-beda: tiap halaman punya keyframes sendiri
  let pageCss = "";
  groups.forEach((g, gi) => {
    pageCss += `.pg${gi}{opacity:0;animation:pg${gi} ${T}s infinite}@keyframes pg${gi}{0%,${pct(starts[gi])}%{opacity:0}${pct(starts[gi] + 0.05)}%,${pct(starts[gi] + pageDur[gi] - 0.1)}%{opacity:1}${pct(starts[gi] + pageDur[gi])}%,100%{opacity:0}}`;
  });
  let gi2 = 0;
  pages = pages.replace(/class="pg" style="animation-delay:[\d.]+s"/g, () => `class="pg${gi2++ % N}"`);
  gi2 = 0;
  cats = cats.replace(/class="pg" style="animation-delay:[\d.]+s"/g, () => `class="pg${gi2++ % N}"`);
  // panel party kiri (LEADER)
  const leader = (y, label, nameStr, sub, col) => {
    const lt = text("anton", label, 24);
    const ntx = text("li", nameStr, 22);
    const st = text("li", sub, 14);
    return `<g transform="translate(0 ${y})"><path d="M-10 0H420L400 54H-10Z" fill="#07080e"/><path d="M-10 0H120L100 54H-10Z" fill="${col}"/>
<g transform="translate(24 46) rotate(-90)">${sk(lt, 0, 0, "#fff", "", 0)}</g>${at(ntx, 140, 8, "#fff")}${at(st, 142, 34, CY)}</g>`;
  };
  const css = `${BUB_CSS(H)}${pageCss}
.rs{opacity:0;animation:rs ${T}s infinite}@keyframes rs{0%,${pct(PER - 0.05)}%{opacity:1}${pct(PER)}%,100%{opacity:0}}
.lp{animation:lp .6s cubic-bezier(.2,.9,.2,1) both}
@keyframes lp{from{transform:translateX(-200px)}}`;
  const defs = `<linearGradient id="sk-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2cb6ff"/><stop offset=".45" stop-color="#0d4fe6"/><stop offset="1" stop-color="#06208f"/></linearGradient>
<linearGradient id="sk-hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dce4"/><stop offset="1" stop-color="#9aa0ad"/></linearGradient>`;
  const body = `<rect width="${W}" height="${H}" fill="url(#sk-bg)"/>
${img ? `<image href="${img}" x="-220" y="40" width="1100" height="620" preserveAspectRatio="xMidYMid slice" opacity=".32"/>` : ""}
${bubbles(W, H, 14, 31, 0.4)}
<path d="M0 0H${W}V96L0 128Z" fill="#fff"/><path d="M500 106L${W} 92V100L500 113Z" fill="${RED}"/>
${sk(hd, 34, 6, "url(#sk-hd)")}
${chev(800, 1)}${sk(lb, 812, 22, "#fff", 'stroke="#111" stroke-width="2.5"')}${sk(rb, 1060, 22, "#fff", 'stroke="#111" stroke-width="2.5"')}${chev(1150, -1)}
${cats}
<g class="lp">${leader(330, "LEADER", String(profile.nickname || "Vassell"), String(EN(profile, "title") || "Full Stack Developer"), "#1f7bff")}${leader(394, "PARTY", "Next.js  ·  Laravel", "Main stack", "#e2337a")}</g>
${pages}
${guide(W, H - 86, "Which skill do you want to use?", "Guide", [["A", "Confirm"], ["B", "Back"]])}`;
  write("skills.svg", svg({ w: W, h: H, title: "Skills: " + groups.map((g) => `${g.group}: ${(g.items || []).join(", ")}`).join(" | "), css, defs, body }));
}

/* ================================================================== 4. SOCIAL LINK (LIST P3R) */
const ARC_SUB = { Magician: "The Spark", Chariot: "The Drive", Priestess: "The Insight", Star: "The Hope", Fool: "The Journey", Lovers: "The Bond", Sun: "The Light", Moon: "The Mystery" };
function social() {
  const W = 1200;
  const H = 600;
  const list = (confidants.length
    ? confidants
    : [
        { arcana: "Magician", arcanaNo: "I", rank: 8 },
        { arcana: "Chariot", arcanaNo: "VII", rank: 6 },
        { arcana: "Priestess", arcanaNo: "II", rank: 7 },
        { arcana: "Star", arcanaNo: "XVII", rank: 5 },
      ]
  ).slice(0, 5);
  const N = list.length;
  const STEP = 1.8;
  const img = dataUri("web/public/opening/menu-idle-poster.webp", "image/webp");
  const row = (c, i, on) => {
    const x = 48 + i * 14;
    const y = 128 + i * 92;
    const wR = 540;
    const sub = String(EN(c, "role") || "").includes("[EDIT]") || !EN(c, "role") ? ARC_SUB[c.arcana] || "Friend" : EN(c, "role");
    const no = text("li", c.arcanaNo || "0", 16);
    const an = text("li", c.arcana, 32);
    const rk = text("li", "RANK", 14);
    const isMax = (c.rank || 0) >= 10;
    const rn = text("anton", isMax ? "MAX" : String(c.rank || 1), 44);
    const st = text("l9", sub, 17);
    const top = on ? "#fff" : "#0d1f73";
    const ink = on ? "#07070d" : "#fff";
    const bot = on ? "#07070d" : "#62e4ff";
    const sink = on ? "#fff" : "#0a1a5c";
    return `<g>
<path d="M${x + 12} ${y}H${x + wR}L${x + wR - 8} ${y + 48}H${x + 4}Z" fill="${top}" ${on ? "" : 'stroke="#62e4ff" stroke-width="1.5"'}/>
<path d="M${x + 4} ${y + 48}H${x + wR - 8}L${x + wR - 13} ${y + 78}H${x}Z" fill="${bot}"/>
<g transform="translate(${x + 22} ${y + 8}) skewX(-10)"><rect width="${r(no.w + 14)}" height="32" fill="${on ? "#07070d" : "none"}" stroke="${on ? "#07070d" : "#fff"}" stroke-width="1.6"/>${mid(no, (no.w + 14) / 2, 16, on ? "#fff" : "#fff")}</g>
${at(an, x + 50 + no.w, y + 9, ink)}
${isMax ? "" : at(rk, x + wR - 64 - rn.w - rk.w, y + 26, on ? "#07070d" : CY)}${sk(rn, x + wR - 40 - rn.w, y + 3, ink)}
${mid(st, x + wR / 2, y + 63, sink)}
${on ? `<path d="M${x + wR} ${y}h8l-17 78h-8z" fill="${RED}"/>` : ""}
</g>`;
  };
  const rows = list.map((c, i) => row(c, i, false)).join("");
  const sels = list.map((c, i) => `<g class="ls" style="animation-delay:${r(i * STEP)}s">${row(c, i, true)}</g>`).join("");
  const lst = text("anton", "LIST", 64);
  const css = `${BUB_CSS(H)}
${windowCss("ls", N, STEP)}
.gw{animation:gw 1s cubic-bezier(.2,.9,.2,1) both}
@keyframes gw{from{opacity:0;transform:translate(80px,40px)}}`;
  const defs = `<linearGradient id="sl-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e8cff"/><stop offset=".5" stop-color="#0c3fe0"/><stop offset="1" stop-color="#061c86"/></linearGradient>`;
  const body = `<rect width="${W}" height="${H}" fill="url(#sl-bg)"/>
${img ? `<g transform="translate(${W} 0) scale(-1 1)"><image href="${img}" x="-260" y="0" width="1100" height="620" preserveAspectRatio="xMidYMid slice" opacity=".33"/></g>` : ""}
${bubbles(W, H, 14, 41, 0.4)}
<g class="gw">${ghost("SOCIAL LINK", 900, 440, 150, -64)}</g>
${sk(lst, 58, 40, "#fff")}
${rows}${sels}
${guide(W, H - 86, "Whose S. Link do you want to view?", "Guide", [["A", "Confirm"], ["B", "Back"]])}`;
  write("social-link.svg", svg({ w: W, h: H, title: "Social Link: " + list.map((c) => `${c.arcana} rank ${c.rank}`).join(", "), css, defs, body }));
}

/* ================================================================== 5. CALENDAR (transisi hari P3R) + easter egg Dark Hour */
function calendar() {
  const W = 1200;
  const H = 380;
  const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const start = Date.UTC(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  // titik pusat (hari ini) dan arah garis tanggal
  const PX = 640;
  const PY = 196;
  const DX = 118;
  const DY = -70;
  const steps = 4;
  const STEP = 2.4;
  const T = steps * STEP;
  const pct = (sec) => r((sec / T) * 100);
  let strip = "";
  for (let d = -6; d <= 10; d++) {
    const ms = start + d * 86400000;
    const dt = new Date(ms);
    const x = PX + d * DX;
    const y = PY + d * DY;
    const m = moonAt(ms + 12 * 3600000);
    const dn = text("li", String(dt.getUTCDate()), 46);
    const wdName = DAYS[dt.getUTCDay()];
    const wd = text("li", wdName, 14, { ls: 0.08 });
    const col = wdName === "SUN" ? RED : wdName === "SAT" ? "#3f8cff" : null;
    strip += `<g>${right(dn, x - 6, y - dn.h / 2 - 4, "#fff")}${at(wd, x + 2, y - wd.h - 2, "#fff")}${col ? `<rect x="${x + 2}" y="${y + 2}" width="${r(wd.w)}" height="3" fill="${col}"/>` : ""}
${moonIcon(x + 70, y - 12, 13, m.lit, m.waxing, { ring: "#c9ced8", dark: "#2a2d38", light: "#f1f3f6" })}</g>`;
  }
  let kf = "";
  for (let k = 0; k <= steps; k++) {
    const a = k * STEP;
    kf += `${pct(a)}%,${pct(Math.min(T, a + STEP - 0.7))}%{transform:translate(${-k * DX}px,${-k * DY}px)}`;
  }
  const mo = text("anton", String(TODAY.getMonth() + 1), 120);
  const yr = text("l9", String(TODAY.getFullYear()), 16);
  const mn = text("l9", MON[TODAY.getMonth()], 13);
  const css = `
.strip{animation:strip ${T}s cubic-bezier(.6,0,.2,1) infinite}
@keyframes strip{${kf}100%{transform:translate(${-steps * DX}px,${-steps * DY}px)}}
.fade{animation:fade ${T}s infinite}
@keyframes fade{0%{opacity:0}3%,95%{opacity:1}100%{opacity:0}}
.rg{transform-origin:${PX}px ${PY}px;animation:rg ${STEP}s ease-out infinite}
@keyframes rg{0%{transform:scale(.6);opacity:0}30%{opacity:1}100%{transform:scale(1.15);opacity:0}}`;
  const defs = `${EGG_DEFS}<linearGradient id="cl-band" x1="0" x2="1"><stop offset="0" stop-color="#1645d0"/><stop offset="1" stop-color="#1d5cf0"/></linearGradient>`;
  // pita biru diagonal lewat titik hari ini
  const s = -0.26;
  const band = (yc, half) => `M0 ${r(yc - PX * s - half)}L${W} ${r(yc + (W - PX) * s - half)}V${r(yc + (W - PX) * s + half)}L0 ${r(yc - PX * s + half)}Z`;
  const body = `<rect width="${W}" height="${H}" fill="#1c1e26"/>
<path d="${band(PY - 20, 62)}" fill="url(#cl-band)"/>
<path d="M${PX - 6 * DX} ${PY - 6 * DY}L${PX + 6 * DX} ${PY + 6 * DY}" stroke="#fff" stroke-width="1.6"/>
<g class="rg"><circle cx="${PX + 32}" cy="${PY - 14}" r="58" fill="none" stroke="#5fa8ff" stroke-width="2"/><circle cx="${PX + 32}" cy="${PY - 14}" r="78" fill="none" stroke="#5fa8ff" stroke-width="1.2" stroke-dasharray="40 16"/></g>
<circle cx="${PX + 70}" cy="${PY - 12}" r="20" fill="none" stroke="#fff" stroke-width="2"/>
<g class="fade"><g class="strip">${strip}</g></g>
<g transform="translate(70 ${r(PY - 20 - PX * s - 70)})">${at(yr, 0, 0, "#fff")}${at(mn, 2, 22, "#fff")}${sk(mo, 70, -30, "#fff")}</g>
${hud(1000, 30, 24, 21)}
${guide(W, H - 84, "See you tomorrow.", "Calendar", [["A", "Next Day"]])}
${eggTint(W, H)}`;
  write("calendar.svg", svg({ w: W, h: H, title: "Calendar: see you tomorrow", css, defs, body }));
}

/* ================================================================== 5. QUEST (Tartarus: SELECT TERMINAL + ANALYSIS) */
const BLOCKS = [
  ["THEBEL", 5, "1st", "#1aff66"],
  ["ARQA", 28, "2nd", "#b77bff"],
  ["YABBASHAH", 77, "3rd", "#3fe0ff"],
  ["TZIAH", 125, "4th", "#ffcc33"],
  ["HARABAH", 180, "5th", "#ff3b6b"],
  ["ADAMAH", 236, "6th", "#e9f0f7"],
];
function quest() {
  const W = 1200;
  const H = 660;
  const list = heists.slice(0, 6);
  const N = list.length || 1;
  const DUR = 3.4;
  const T = N * DUR;
  const pct = (sec) => r((sec / T) * 100);
  // lantai kotak-kotak dalam perspektif (titik hilang di tengah)
  const VX = 640;
  const VY = 380;
  let floor = "";
  const rowsY = [];
  for (let k = 0; k <= 9; k++) rowsY.push(VY + 6 + Math.pow(k / 9, 1.9) * (H - VY));
  const colsX = (yy) => {
    const out = [];
    for (let c = -12; c <= 12; c++) out.push(VX + c * 140 * ((yy - VY) / (H - VY)) * 1.6);
    return out;
  };
  for (let k = 0; k < 9; k++) {
    const a = colsX(rowsY[k]);
    const b = colsX(rowsY[k + 1]);
    for (let c = 0; c < a.length - 1; c++) {
      if ((k + c) % 2) continue;
      floor += `<polygon points="${r(a[c])},${r(rowsY[k])} ${r(a[c + 1])},${r(rowsY[k])} ${r(b[c + 1])},${r(rowsY[k + 1])} ${r(b[c])},${r(rowsY[k + 1])}"/>`;
    }
  }
  // panel terminal
  const term = text("li", "SELECT TERMINAL", 30);
  const q = text("li", "Where do you want to go?", 15);
  let rows = "";
  list.forEach((h, i) => {
    const [bn, fl] = BLOCKS[i % 6];
    const y = 142 + i * 52;
    const f = text("li", `${fl}`, 32);
    const F = text("li", "F", 18);
    const nm = text("li", bn, 14, { ls: 0.16 });
    rows += `${right(f, 120, y + 8, WH)}${at(F, 124, y + 22, WH)}${at(nm, 150, y + 20, BLOCKS[i % 6][3])}`;
  });
  const sel = list
    .map((h, i) => {
      const y = 142 + i * 52;
      const [bn, fl, , c] = BLOCKS[i % 6];
      const f = text("li", `${fl}`, 32);
      const F = text("li", "F", 18);
      const nm = text("li", bn, 14, { ls: 0.16 });
      return `<g class="pg" style="animation-delay:${r(i * DUR)}s"><rect x="40" y="${y}" width="340" height="46" fill="${WH}"/><rect x="40" y="${y}" width="7" height="46" fill="${c}"/>${right(f, 120, y + 8, NAVY)}${at(F, 124, y + 22, NAVY)}${at(nm, 150, y + 20, NAVY)}<path d="M350 ${y + 23}l8 -6v12z" fill="${NAVY}"/></g>`;
    })
    .join("");
  // halaman analisis per proyek
  let pages = "";
  list.forEach((h, i) => {
    const [bn, fl, ord, c] = BLOCKS[i % 6];
    const big = text("li", ord.replace(/\D/g, ""), 120);
    const sup = text("li", ord.replace(/\d/g, ""), 30);
    const blk = text("li", "Block", 32);
    const vname = text("anton", bn, 150);
    const nameLines = wrap("li", h.codename, 34, 520);
    const nm = nameLines.slice(0, 2).map((ln, k) => at(text("li", ln, 34), 460, 286 + k * 42, WH)).join("");
    const nmH = Math.min(2, nameLines.length) * 42;
    const metaY = 300 + nmH;
    const meta = [
      ["TYPE", EN(h, "category") || h.category || h.type],
      ["PERIOD", EN(h, "period") || h.period],
      ["ROLE", EN(h, "role") || h.role],
    ]
      .filter(([, v]) => v)
      .map(([k, v], j) => {
        const y = metaY + j * 36;
        return `<rect x="460" y="${y}" width="520" height="30" fill="rgba(255,255,255,.06)"/>${at(text("li", k, 13, { ls: 0.12 }), 472, y + 9, c)}${at(text("l9", String(v).slice(0, 46), 16), 572, y + 7, WH)}`;
      })
      .join("");
    let cx = 460;
    const chipY = metaY + 3 * 36 + 14;
    const chips = (h.loot || [])
      .slice(0, 6)
      .map((t) => {
        const tt = text("li", t, 14);
        const w = tt.w + 24;
        const s = `<path d="M${cx + 6} ${chipY}H${cx + w}L${cx + w - 6} ${chipY + 28}H${cx}Z" fill="none" stroke="${c}" stroke-width="1.6"/>${mid(tt, cx + w / 2, chipY + 14, WH)}`;
        cx += w + 8;
        return cx > 1000 ? "" : s;
      })
      .join("");
    const st = text("li", String(EN(h, "status") || h.status || "").toUpperCase(), 13, { ls: 0.14 });
    const code = text("li", h.code || "", 14, { ls: 0.12 });
    pages += `<g class="pg" style="animation-delay:${r(i * DUR)}s">
<g opacity=".55">${at(vname, 1188 - vname.w * 0.001, 30, "none", `stroke="${c}" stroke-width="2" transform-origin="0 0"`)}</g>
<g class="slide" style="animation-delay:${r(i * DUR)}s">
${at(big, 440, 70, c)}${at(sup, 440 + big.w + 4, 78, c)}${at(blk, 440 + big.w + 10, 120, WH)}
<path d="M458 238H1000V${chipY + 50}H440Z" fill="rgba(2,8,5,.72)" stroke="${c}" stroke-opacity=".55" stroke-width="1.5"/>
<rect x="460" y="252" width="${r(text("li", "ANALYSIS", 14, { ls: 0.18 }).w + 22)}" height="24" fill="${c}"/>${at(text("li", "ANALYSIS", 14, { ls: 0.18 }), 471, 257, "#040706")}${right(code, 984, 258, c)}
${nm}${meta}${chips}
${st.w ? `<rect x="${r(984 - st.w - 20)}" y="${chipY + 34}" width="${r(st.w + 20)}" height="1" fill="none"/>` : ""}
</g></g>`;
  });
  // nama blok vertikal (outline besar) di kanan: dibuat terpisah supaya berputar 90 derajat
  const vnames = list
    .map((h, i) => {
      const [bn, , , c] = BLOCKS[i % 6];
      const t = text("anton", bn, 130);
      return `<g class="pg" style="animation-delay:${r(i * DUR)}s"><g transform="translate(1180 ${r(Math.min(H - 20, 60 + t.w))}) rotate(-90)">${at(t, 0, -t.h, "none", `stroke="${c}" stroke-width="2.2" opacity=".6"`)}</g></g>`;
    })
    .join("");
  pages = pages.replace(/<g opacity="\.55">.*?<\/g>\n/g, "");
  const css = `
.pg{opacity:0;animation:pg ${T}s infinite}
@keyframes pg{0%{opacity:0}1.2%,${pct(DUR - 0.2)}%{opacity:1}${pct(DUR)}%,100%{opacity:0}}
.slide{animation:slide ${T}s infinite}
@keyframes slide{0%{transform:translateX(60px)}${pct(0.45)}%,100%{transform:none}}
.fl{animation:fl 1.6s linear infinite}
@keyframes fl{to{transform:translateY(0)}}
.orb{animation:orb 3s ease-in-out infinite}
@keyframes orb{50%{opacity:.35}}`;
  const tower = (() => {
    const R2 = rng(5);
    let s2 = "";
    let y = 330;
    let k = 0;
    while (y > 40) {
      const kk = (330 - y) / 290;
      const w = 150 * (1 - kk) + 24 + R2() * 20;
      const hh = 16 + R2() * 22;
      const lean = Math.sin(kk * 4) * 18 * kk;
      s2 += `<rect x="${r(900 - w / 2 + lean)}" y="${r(y - hh)}" width="${r(w)}" height="${r(hh)}"/>`;
      if (R2() < 0.5) s2 += `<circle class="orb" cx="${r(900 + lean + (R2() - 0.5) * w)}" cy="${r(y - hh / 2)}" r="${r(3 + R2() * 4)}" fill="#7dfff0" style="animation-delay:${r(-R2() * 3)}s"/>`;
      y -= hh * 0.85;
      k++;
    }
    return s2 + `<path d="M902 46l8 -60 8 60z"/>`;
  })();
  const defs = `<radialGradient id="q-bg" cx="58%" cy="30%" r="90%"><stop offset="0" stop-color="#14502b"/><stop offset=".45" stop-color="#0a2817"/><stop offset="1" stop-color="#020604"/></radialGradient>
<radialGradient id="q-moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eaffc0"/><stop offset=".7" stop-color="#b6f56a"/><stop offset="1" stop-color="#6fd64a" stop-opacity="0"/></radialGradient>
<linearGradient id="q-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd393" stop-opacity="0"/><stop offset=".35" stop-color="#5fd393" stop-opacity=".35"/><stop offset="1" stop-color="#5fd393" stop-opacity=".55"/></linearGradient>`;
  const body = `<rect width="${W}" height="${H}" fill="url(#q-bg)"/>
<circle cx="980" cy="120" r="110" fill="url(#q-moon)" opacity=".9"/>
<g fill="#031109" stroke="#2bff86" stroke-opacity=".3" stroke-width="1.2">${tower}</g>
<g fill="url(#q-floor)">${floor}</g>
<rect y="${VY}" width="${W}" height="${H - VY}" fill="url(#q-bg)" opacity=".35"/>
${vnames}
<g>
<path d="M40 60H400V480L382 498H40Z" fill="rgba(2,10,5,.86)" stroke="#1aff66" stroke-opacity=".6" stroke-width="1.5"/>
<path d="M56 78l7 -12 7 12h-4v8h-6v-8zM54 92h18v4H54z" fill="#1aff66"/>
${at(term, 82, 66, WH)}${at(q, 58, 110, "#7dffb2")}
${rows}${sel}
</g>
${pages}
${guide(W, H - 86, "Where do you want to go?", "Terminal", [["A", "Warp"], ["B", "Cancel"]])}`;
  write("quest.svg", svg({ w: W, h: H, title: "Projects: " + list.map((h) => h.codename).join(" | "), css, defs, body }));
}

/* ================================================================== 8. JUKEBOX */
function jukebox() {
  const W = 1200;
  const H = 380;
  const bg = waterBg(W, H, "jb", 23, "MUSIC");
  const tracks = (playlist.tracks || []).slice(0, 5);
  const N = tracks.length || 1;
  const DUR = 4;
  const T = N * DUR;
  const pct = (sec) => r((sec / T) * 100);
  const img = dataUri("web/public/title/classroom-poster.webp", "image/webp");
  const DX = 220;
  const DY = 190;
  let grooves = "";
  for (let g = 40; g < 140; g += 7) grooves += `<circle cx="${DX}" cy="${DY}" r="${g}" fill="none" stroke="#fff" stroke-opacity="${g % 14 ? 0.06 : 0.12}"/>`;
  const pages = tracks
    .map((t, i) => {
      const lines = wrap("li", t.title, 38, 670).slice(0, 2);
      const tt = lines.map((ln, k) => at(text("li", ln, 38), 430, 118 + k * 46, WH)).join("");
      const ar = text("l7", t.artist || "", 17);
      const no = text("anton", String(i + 1).padStart(2, "0"), 26);
      const du = text("li", t.duration || "", 16);
      return `<g class="pg" style="animation-delay:${r(i * DUR)}s">${at(no, 430, 76, RED)}${tt}${at(ar, 430, 118 + lines.length * 46 + 4, "#bfe4ff")}${right(du, 1110, 288, "#bfe4ff")}</g>`;
    })
    .join("");
  let eq = "";
  for (let b = 0; b < 26; b++) {
    const d = r(0.5 + ((b * 37) % 11) / 14);
    eq += `<rect class="eq" x="${430 + b * 11}" y="230" width="7" height="34" fill="${b % 5 === 0 ? RED : CY}" style="animation-duration:${d}s;animation-delay:${r(-b * 0.13)}s"/>`;
  }
  const css = `${BUB_CSS(H)}
.disc{transform-origin:${DX}px ${DY}px;animation:spin 6s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.pg{opacity:0;animation:pg ${T}s infinite}
@keyframes pg{0%{opacity:0;transform:translateX(30px)}2%,${pct(DUR - 0.25)}%{opacity:1;transform:none}${pct(DUR)}%,100%{opacity:0}}
.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq .7s ease-in-out infinite alternate}
@keyframes eq{from{transform:scaleY(.15)}to{transform:scaleY(1)}}
.prog{transform-origin:430px 0;animation:prog ${DUR}s linear infinite}
@keyframes prog{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.note{animation:note 3s ease-out infinite}
@keyframes note{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(40px,-90px) rotate(20deg)}}`;
  const defs = `${bg.defs}<clipPath id="jb-lab"><circle cx="${DX}" cy="${DY}" r="56"/></clipPath>
<radialGradient id="jb-disc" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#1c2c5a"/><stop offset="1" stop-color="#02061a"/></radialGradient>
<linearGradient id="jb-sh" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const note = (x, y, d) => `<g class="note" style="animation-delay:${d}s"><path d="M${x} ${y}v-30l18 -5v28" fill="none" stroke="${CY}" stroke-width="3"/><circle cx="${x - 5}" cy="${y}" r="6" fill="${CY}"/><circle cx="${x + 13}" cy="${y - 2}" r="6" fill="${CY}"/></g>`;
  const hd = text("anton", "JUKEBOX", 40);
  const body = `${bg.body}
<circle cx="${DX + 6}" cy="${DY + 10}" r="148" fill="#000" opacity=".35"/>
<g class="disc"><circle cx="${DX}" cy="${DY}" r="145" fill="url(#jb-disc)" stroke="#9fd0ff" stroke-opacity=".4" stroke-width="2"/>${grooves}
${img ? `<image href="${img}" x="${DX - 100}" y="${DY - 56}" width="200" height="112" preserveAspectRatio="xMidYMid slice" clip-path="url(#jb-lab)"/>` : `<circle cx="${DX}" cy="${DY}" r="56" fill="${BLUE}"/>`}
<circle cx="${DX}" cy="${DY}" r="56" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="${DX}" cy="${DY}" r="7" fill="${NAVY}"/></g>
<circle cx="${DX}" cy="${DY}" r="145" fill="url(#jb-sh)"/>
<path d="M${DX + 150} 40l-30 22v100l-42 34" fill="none" stroke="#cfe3ff" stroke-width="6" stroke-linecap="round"/><circle cx="${DX + 150}" cy="40" r="12" fill="#cfe3ff"/>
${note(DX + 140, 120, 0)}${note(DX + 110, 170, 1.5)}
${sk(hd, 430, 18, "#fff")}<rect x="432" y="${r(24 + hd.h)}" width="70" height="4" fill="${RED}"/>
${pages}
${eq}
<rect x="430" y="296" width="680" height="6" rx="3" fill="rgba(255,255,255,.18)"/>
<rect class="prog" x="430" y="296" width="680" height="6" rx="3" fill="${CY}"/>
<g transform="translate(430 318)" fill="${WH}"><path d="M0 0v20l-14 -10z"/><rect x="2" y="0" width="3" height="20"/>
<g transform="translate(44 0)"><rect width="6" height="20"/><rect x="11" width="6" height="20"/></g>
<g transform="translate(96 0)"><path d="M0 0v20l14 -10z"/><rect x="14" y="0" width="3" height="20"/></g></g>`;
  write("jukebox.svg", svg({ w: W, h: H, title: "Jukebox: " + tracks.map((t) => t.title).join(" | "), css, defs, body }));
}

/* ================================================================== 10. BUTTONS + DIVIDER */
const ICON = {
  live: `<circle cx="0" cy="0" r="15" fill="none" stroke="currentColor" stroke-width="3"/><path d="M-15 0H15M0 -15c-8 8-8 22 0 30M0 -15c8 8 8 22 0 30" fill="none" stroke="currentColor" stroke-width="2.6"/>`,
  github: `<path d="M-9 -9l-10 9 10 9M9 -9l10 9 -10 9M4 -15l-8 30" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  linkedin: `<rect x="-16" y="-16" width="32" height="32" rx="5" fill="currentColor"/><rect x="-10" y="-3" width="5" height="13" fill="${NAVY}"/><circle cx="-7.5" cy="-8" r="3" fill="${NAVY}"/><path d="M0 10V-3h4.5v2c1.5-2.5 8-3.5 8 2.5V10h-5V3c0-3-3.5-3-3.5 0v7z" fill="${NAVY}"/>`,
  email: `<rect x="-17" y="-12" width="34" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M-15 -9l15 11 15 -11" fill="none" stroke="currentColor" stroke-width="3"/>`,
};
function button(name, label, sub, delay) {
  const W = 300;
  const H = 84;
  const t = text("anton", label, 34);
  const s2 = text("l9", sub, 11, { ls: 0.08 });
  const css = `.shn{animation:shn 3.6s ease-in-out infinite ${delay}s}
@keyframes shn{0%{transform:translateX(-120px) skewX(-20deg)}50%,100%{transform:translateX(420px) skewX(-20deg)}}
.arr{animation:arr 1s ease-in-out infinite alternate}
@keyframes arr{to{transform:translateX(6px)}}
.wd{animation:wd 2.4s ease-in-out infinite alternate ${delay}s;transform-origin:40px 42px}
@keyframes wd{to{transform:scaleX(1.12)}}`;
  const defs = `<linearGradient id="b-sh" x1="0" x2="1"><stop offset="0" stop-color="${CY}" stop-opacity="0"/><stop offset=".5" stop-color="${CY}" stop-opacity=".45"/><stop offset="1" stop-color="${CY}" stop-opacity="0"/></linearGradient>
<clipPath id="b-cl"><path d="M14 6H296L284 76H2Z"/></clipPath>`;
  const body = `<path d="M20 12H298L286 82H8Z" fill="${NAVY}" opacity=".55"/>
<path d="M14 6H296L284 76H2Z" fill="#fff" stroke="#07070d" stroke-width="2.5"/>
<g clip-path="url(#b-cl)"><rect class="shn" x="0" y="0" width="70" height="84" fill="url(#b-sh)"/></g>
<g clip-path="url(#b-cl)"><g class="wd"><path d="M6 66L84 12 78 40 12 80Z" fill="${RED}"/></g></g>
<g transform="translate(46 42)">${ICON[name].replace(/currentColor/g, "#07070d").replace(new RegExp(NAVY, "g"), "#fff")}</g>
${sk(t, 86, 14, "#07070d")}${at(s2, 88, 18 + t.h + 8, "#1b3fc9")}
<g class="arr"><path d="M256 30l12 11 -12 11" fill="none" stroke="#07070d" stroke-width="4" stroke-linejoin="round"/></g>`;
  write(`btn-${name}.svg`, svg({ w: W, h: H, title: label, css, defs, body }));
}
function buttons() {
  button("live", "VISIT SITE", "VASSELLENHA.VERCEL.APP", 0);
  button("github", "GITHUB", "@VASSELLENHA", 0.4);
  button("linkedin", "LINKEDIN", "CONNECT WITH ME", 0.8);
  button("email", "EMAIL", "SEND A REQUEST", 1.2);
}
function divider() {
  const W = 1200;
  const H = 60;
  const css = `${BF_CSS}
.fly{animation:fly 9s linear infinite}
@keyframes fly{from{transform:translate(-60px,30px)}to{transform:translate(1260px,30px)}}
.bob{animation:bob 1.2s ease-in-out infinite alternate}
@keyframes bob{to{transform:translateY(-8px)}}
.run{animation:run 3s linear infinite}
@keyframes run{from{transform:translateX(-300px)}to{transform:translateX(1200px)}}`;
  const defs = `${BF_DEFS("dv")}<linearGradient id="dv-l" x1="0" x2="1"><stop offset="0" stop-color="${CY}" stop-opacity="0"/><stop offset=".5" stop-color="${CY}"/><stop offset="1" stop-color="${CY}" stop-opacity="0"/></linearGradient>
<linearGradient id="dv-r" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const body = `<rect x="0" y="29" width="${W}" height="2" fill="url(#dv-l)" opacity=".7"/>
<rect class="run" x="0" y="28" width="300" height="4" fill="url(#dv-r)"/>
<path d="M600 18l12 12 -12 12 -12 -12z" fill="${NAVY}" stroke="${CY}" stroke-width="2"/><path d="M600 25l5 5 -5 5 -5 -5z" fill="${RED}"/>
<g class="fly"><g class="bob">${butterfly(0.55, "dv")}</g></g>`;
  write("divider.svg", svg({ w: W, h: H, title: "divider", css, defs, body }));
}

/* ================================================================== README.md (gambar saja) */
function readme() {
  const gh = profile.links?.github || "https://github.com/vassellenha";
  const li = profile.links?.linkedin || "";
  const mail = profile.email ? `mailto:${profile.email}` : LIVE;
  const img = (f, alt, w = "100%") => `<img src="assets/${f}" alt="${alt}" width="${w}"/>`;
  const a = (href, inner) => `<a href="${href}">${inner}</a>`;
  const DV = img("divider.svg", "");
  const md = `<!-- Dibuat otomatis oleh scripts/gen-readme.mjs. Jalankan: node scripts/gen-readme.mjs -->
<div align="center">

${a(LIVE, img("hero.svg", `${profile.name || "Vassell"}, portfolio inspired by Persona 3 Reload`))}

${a(LIVE, img("btn-live.svg", "Visit the live site", "24%"))}
${a(gh, img("btn-github.svg", "GitHub", "24%"))}
${li ? a(li, img("btn-linkedin.svg", "LinkedIn", "24%")) : ""}
${a(mail, img("btn-email.svg", "Email", "24%"))}

${DV}

${img("stats.svg", "Social stats")}

${DV}

${img("skills.svg", "Skills")}

${a(LIVE, img("quest.svg", "Projects"))}

${DV}

${img("social-link.svg", "Social Link")}

${img("jukebox.svg", "Jukebox")}

${DV}

${a(LIVE, img("calendar.svg", "See you tomorrow"))}

</div>
`;
  fs.writeFileSync(P("README.md"), md);
  console.log("  README.md");
}
/* ================================================================== RUN */
const only = process.argv[2];
const JOBS = { hero, status, skills, quest, social, jukebox, calendar, buttons, divider, readme };
for (const [k, fn] of Object.entries(JOBS)) if (!only || only === k) fn();
