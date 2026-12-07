"use client";
// Pembuka situs, digambar di <canvas> dan disinkronkan ke audio:
//   Bawaan "Sinking" (lihat OPENING): dari bawah air melihat permukaan -> siluet menyebur, gelembung
//   -> tenggelam pelan, kamera ikut turun, makin gelap -> di dasar mata (iris bermotif jam) terbuka -> flash
//   -> bawah air terang, karakter melayang + nama. Alternatif "Midnight" ala Persona 3: kota biru malam, jam menara 23:59 -> 00:00 -> lampu kota padam dari kiri ke kanan,
//   langit & bulan berubah hijau (Dark Hour) -> hening -> menara tumbuh setingkat tiap dentuman, kamera naik
//   -> kilat -> layar retak bertahap -> pecah, ilustrasi + nama tepat saat lagu masuk bagian puncak.
// (versi lama P5, tidak dipakai lagi:)
//   langsung jalan saat halaman dibuka: tinta putih -> layar merah + siluet
//   -> kaca retak, siluet melompat, debu -> kolase keping berisi potongan ilustrasi -> pecah ke gelap
//   -> serangan beruntun (sapuan tinta hitam + kilatan bintang) -> bintang putih & merah
//   -> siluet mendarat, berdiri -> ilustrasi penuh + nama, tepat saat lagu masuk bagian puncak.
// Jam animasi mengikuti posisi lagu (lib/bgm.js), jadi gambar, SFX (public/sfx/intro.mp3) dan musik selalu serempak.
// Sekali per sesi; Esc / "Lewati" menutup. Dilewati sepenuhnya bila prefers-reduced-motion.
import { useEffect, useRef, useState } from "react";
import TT from "./T";
import TitleScreen from "./TitleScreen";
import { useRouter } from "next/navigation";
import { navTo, sectionHref } from "../lib/sections";
import { flushSync } from "react-dom";
import { sharedAudio, samePath, playPortfolioSong } from "../lib/bgm";
import { loadingWipe } from "../lib/loadWipe";
import { isSfxOn, sfxOutput } from "../lib/sfx";

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const easeIn = (x) => x * x * x;
const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const FONT = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
const RED = "#0055e8";
const PANE = "#0054e6";
// Suara bawaan sengaja pelan; pengunjung bisa mengeraskan dari Jukebox.
const SFX_GAIN = 0.8; // SFX opening dibuat lantang supaya terasa epik
const MUSIC_VOL = 0.28; // bawaan: nyala pelan di opening
// Pilihan opening: "abyss" (video tenggelam + mata jam + kaca pecah), "sinking" (versi kanvas), "midnight".
const OPENING_MODE = "abyss";
const OPEN_MUSIC = 0.7; // selama opening musik ditekan ke 70% supaya SFX lebih menonjol

// Garis waktu (detik), dikunci ke ketukan lagu pembuka (Full Moon Full Life, ~96 BPM, 1 ketukan = 0.6235 s).
// t = 0 jatuh di 1:58.75 lagu (lihat "cue" di public/music/playlist.json); layar pecah di drop 2:09.006.
const T = {
  red: 0.624,
  crack: 1.247,
  jumps: [1.559, 1.715, 1.871, 2.026],
  collage: 1.871,
  glint: 2.182,
  shatter: 2.494,
  black: 2.681,
  redIn: 2.93,
  music: 0.02,
  attack: 4.364,
  giant: 7.497,
  white: 7.646,
  rstar: 7.797,
  rburst: 7.947,
  red2: 8.146,
  fall: 8.447,
  land: 8.699,
  rise: 9.149,
  stand: 9.614,
  snap: 9.997,
  zoom: 10.047,
  flash: 10.146,
  art: 10.85,
  plate: 11.3,
  out: 18.1, // mulai memudar ke beranda; selesai ~2:17.4 tepat sebelum baris berikutnya
};
// Opening "abyss": momen-momen yang dikunci ke lagu (detik sejak 1:58.75). Video diputar konstan AB.rate;
// bagian air terang yang diam di video sudah dipotong (public/opening/abyss.mp4, 9.17 s) supaya tidak kelamaan. Kick di 2:07.45, 2:07.90, 2:08.37;
// jeda hening sesaat di 2:08.75; drop (kick besar) di 2:09.006 = impact frames; vokal "Only time will tell"
// "!!" menghantam bersama cut-in mata (kick pertama); lagu diredam selama cut-in; kartu Arcana jatuh masuk di drop
// (2:09.006); "Only" (2:09.30) kartu bersinar; impact frames 2:09.65 sambil lagu naik lagi; "TIME will tell" (2:09.95)
// = pita pecah seketika jadi keping besar ke arah kamera + nama menghantam masuk, lalu ditahan sepanjang
// "...magnitude of deeds" dan "Longer we wait (2:13.86) ... sweeter kiss", lalu ke beranda di 2:17.3 (LRCLIB).
// Opening yang dibuka dari menu (Opening di menu pembuka / menu M) mulai sesaat sebelum nyebur:
// layar putih dipersingkat, cipratan air tetap tampil, lalu tenggelam seperti biasa.
const MENU_START = 0.95;
const AB = { drop: 10.252, card: 10.252, only: 10.547, reveal: 11.197, longer: 15.107, splash: 1.247, dimStart: 3.685, descend: 5.074, dark: 8.686, eyeIn: 8.386, o1: 8.699, o2: 9.149, o3: 9.614, crack2: 9.847, gap: 9.997, snap: 10.146, impact: 10.9, rate: 0.72 };
const HITS = [4.364, 4.675, 4.988, 5.3, 5.611, 5.922, 6.235, 6.547, 6.859, 7.17, 7.482, 7.795];
const STRONG = new Set([4.988, 6.235, 7.482]);
const FADE = 2.2; // musik naik pelan dari 2:00

// Posisi potongan ilustrasi (oc-cut.webp) di dalam ilustrasi penuh (oc.jpg 1600x900)
const ART = { w: 1600, h: 900, fx: 0.62, cut: { x: 472, y: 2, w: 878, h: 898 } };

function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ---------- bentuk tinta / asap berlidah api ---------- */
function blobPath(ctx, cx, cy, R, phi, k = 7, amp = 0.3) {
  const n = 168;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    let u = (a * k) / TAU + phi;
    u -= Math.floor(u);
    const l = Math.pow(u, 1.9);
    const r = R * (0.76 + amp * l + 0.05 * Math.sin(a * 5 + phi * 3));
    const ang = a + 0.2 * l;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

/* ---------- figur siluet berartikulasi ---------- */
const POSE = {
  stand: { lean: 0.03, tL: 0.07, kL: 0.06, tR: -0.09, kR: 0.05, aL: 0.14, eL: 0.2, aR: -0.12, eR: 0.25, coat: 0.05 },
  ready: { lean: 0.28, tL: 0.55, kL: 0.8, tR: -0.1, kR: 0.5, aL: 0.5, eL: 0.6, aR: -0.5, eR: 0.7, coat: 0.2 },
  crouch: { lean: 0.62, tL: 1.2, kL: 2.05, tR: 0.45, kR: 1.95, aL: 0.75, eL: 0.5, aR: -0.2, eR: 1.0, coat: 0.38 },
  leap: { lean: 0.06, tL: 0.3, kL: 0.55, tR: -0.25, kR: 0.25, aL: 2.75, eL: 0.25, aR: -0.6, eR: 0.3, coat: 0.5 },
  dash: { lean: 1.05, tL: 1.25, kL: 0.5, tR: -0.9, kR: 0.9, aL: 1.9, eL: 0.2, aR: -1.2, eR: 0.5, coat: 0.9 },
};
function mixPose(a, b, k) {
  const o = {};
  for (const key in a) o[key] = lerp(a[key], b[key], k);
  return o;
}
// (x, y) = titik pijak; h = tinggi figur saat berdiri
function drawFig(ctx, x, y, h, p, o = {}) {
  const dir = (a) => [Math.sin(a), Math.cos(a)];
  const TH = 0.245;
  const SH = 0.245;
  const TO = 0.3;
  const HR = 0.074;
  const UA = 0.15;
  const FA = 0.15;
  const kL = [TH * dir(p.tL)[0], TH * dir(p.tL)[1]];
  const fL = [kL[0] + SH * dir(p.tL - p.kL)[0], kL[1] + SH * dir(p.tL - p.kL)[1]];
  const kR = [TH * dir(p.tR)[0], TH * dir(p.tR)[1]];
  const fR = [kR[0] + SH * dir(p.tR - p.kR)[0], kR[1] + SH * dir(p.tR - p.kR)[1]];
  const neck = [TO * Math.sin(p.lean), -TO * Math.cos(p.lean)];
  const head = [neck[0] + (0.03 + HR) * Math.sin(p.lean * 1.15), neck[1] - (0.03 + HR) * Math.cos(p.lean * 1.15)];
  const sh = [neck[0] * 0.93, neck[1] * 0.93];
  const arm = (a, e) => {
    const el = [sh[0] + UA * dir(a)[0], sh[1] + UA * dir(a)[1]];
    return [el, [el[0] + FA * dir(a + e)[0], el[1] + FA * dir(a + e)[1]]];
  };
  const [eL, hL] = arm(p.aL, p.eL);
  const [eR, hR] = arm(p.aR, p.eR);
  const ground = o.air ? 0 : Math.max(fL[1], fR[1]);
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.flip ? -1 : 1) * h, h);
  ctx.translate(0, -ground);
  ctx.fillStyle = ctx.strokeStyle = o.color || "#000308";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const limb = (a, b, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  };
  // mantel
  const cl = (o.coatLen ?? 0.3) * (1 - 0.35 * p.coat);
  const back = -0.07 - 0.34 * p.coat;
  ctx.beginPath();
  ctx.moveTo(sh[0] - 0.075, sh[1] + 0.01);
  ctx.quadraticCurveTo(-0.11, 0.0, back, cl * (1 - 0.75 * p.coat));
  ctx.lineTo(back * 0.55 - 0.02, cl);
  ctx.lineTo(0.02, cl * 0.92);
  ctx.lineTo(0.085 + 0.05 * p.coat, cl * 0.9);
  ctx.quadraticCurveTo(0.1, 0.0, sh[0] + 0.075, sh[1] + 0.01);
  ctx.closePath();
  ctx.fill();
  limb(sh, eR, 0.05);
  limb(eR, hR, 0.042);
  limb([0, 0], kR, 0.078);
  limb(kR, fR, 0.058);
  limb([0, 0], kL, 0.078);
  limb(kL, fL, 0.058);
  limb(fL, [fL[0] + 0.05, fL[1] + 0.005], 0.04);
  limb(fR, [fR[0] + 0.05, fR[1] + 0.005], 0.04);
  limb([0, 0], sh, 0.15);
  limb(sh, eL, 0.05);
  limb(eL, hL, 0.042);
  // kepala + rambut
  ctx.beginPath();
  ctx.arc(head[0], head[1], HR, 0, TAU);
  ctx.fill();
  const spikes = o.hair ?? 9;
  ctx.beginPath();
  for (let i = 0; i <= spikes * 2; i++) {
    const a = Math.PI * 0.9 + (i / (spikes * 2)) * Math.PI * 1.25;
    const r = HR * (i % 2 ? 1.5 : 0.98);
    const px = head[0] + Math.cos(a) * r - 0.012;
    const py = head[1] + Math.sin(a) * r * 0.95;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.fill();
  ctx.restore();
}
// Pose jatuh tampak depan: tangan terentang, ujung mantel mengembang
function drawFall(ctx, x, y, h, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h, h);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const line = (pts, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  };
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(s * 0.05, -0.27);
    ctx.bezierCurveTo(s * 0.2, -0.24, s * 0.36, -0.3, s * 0.5, -0.2);
    ctx.bezierCurveTo(s * 0.5, -0.02, s * 0.44, 0.12, s * 0.34, 0.2);
    ctx.bezierCurveTo(s * 0.26, 0.08, s * 0.16, 0.06, s * 0.06, 0.16);
    ctx.closePath();
    ctx.fill();
  });
  line([[0, -0.29], [0, 0.04]], 0.17);
  line([[-0.06, -0.28], [-0.22, -0.31], [-0.4, -0.35]], 0.06);
  line([[0.06, -0.28], [0.23, -0.29], [0.41, -0.25]], 0.06);
  line([[-0.04, 0.02], [-0.06, 0.27], [-0.08, 0.52]], 0.085);
  line([[0.04, 0.02], [0.13, 0.2], [0.08, 0.36]], 0.085);
  ctx.beginPath();
  ctx.arc(0.01, -0.4, 0.074, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * 0.95 + (i / 18) * Math.PI * 1.1;
    const r = 0.074 * (i % 2 ? 1.5 : 0.98);
    const px = 0.01 + Math.cos(a) * r;
    const py = -0.4 + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.fill();
  ctx.restore();
}

// Kaca retak ala jaring laba-laba (desain sendiri): retak radial bergerigi dari satu titik hantaman,
// cincin retak cekung yang menyambung antar-retak, cabang pendek, dan zona remuk di pusat.
// Menghasilkan juga sel-sel kepingan (poly) untuk animasi pecah, plus segs datar untuk cahaya bocor.
function buildGlass(W, H, rand) {
  const C = [W * 0.47, H * 0.455];
  const D = Math.hypot(W, H);
  const N = 15;
  const far = D * 0.9;
  // retak radial: polyline bergerigi
  const rays = [];
  for (let i = 0; i < N; i++) {
    let a = (i / N) * TAU + (rand() - 0.5) * 0.28;
    const pts = [[C[0], C[1], 0]];
    let r = D * (0.004 + rand() * 0.004);
    while (r < far) {
      a += (rand() - 0.5) * 0.16;
      const step = D * (0.012 + rand() * 0.03) * (1 + r / (D * 0.25));
      r += step;
      pts.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r * 0.94, r]);
    }
    rays.push({ pts, w: 2.2 + rand() * 2.4 });
  }
  // titik di retak radial i pada jarak r (interpolasi)
  const at = (i, r) => {
    const p = rays[i % N].pts;
    for (let k = 1; k < p.length; k++) {
      if (p[k][2] >= r) {
        const q = (r - p[k - 1][2]) / (p[k][2] - p[k - 1][2] || 1);
        return [lerp(p[k - 1][0], p[k][0], q), lerp(p[k - 1][1], p[k][1], q)];
      }
    }
    const l = p[p.length - 1];
    return [l[0], l[1]];
  };
  // cincin: sambungan cekung antar-retak (makin jarang ke luar)
  const LV = [0.03, 0.07, 0.13, 0.22, 0.36, 0.55];
  const rings = [];
  const cut = Array.from({ length: N }, () => [0]); // jarak potong tiap irisan (untuk sel)
  for (let i = 0; i < N; i++) {
    LV.forEach((lv, j) => {
      if (rand() > 0.95 - j * 0.11) return;
      const r1 = D * lv * (0.85 + rand() * 0.3);
      const r2 = D * lv * (0.85 + rand() * 0.3);
      const a = at(i, r1);
      const b = at(i + 1, r2);
      const mr = ((r1 + r2) / 2) * (0.86 + rand() * 0.08);
      const ma = Math.atan2((a[1] + b[1]) / 2 - C[1], (a[0] + b[0]) / 2 - C[0]);
      const m = [C[0] + Math.cos(ma) * mr, C[1] + Math.sin(ma) * mr * 0.94];
      rings.push({ a, m, b, r: Math.max(r1, r2), w: 1 + rand() * 1.8 * (1 - j * 0.12) });
      cut[i].push((r1 + r2) / 2);
    });
    cut[i].push(far);
  }
  // cabang pendek bergerigi
  const branches = [];
  for (let k = 0; k < 34; k++) {
    const i = Math.floor(rand() * N);
    const r0 = D * (0.02 + rand() * 0.42);
    const s = at(i, r0);
    let an = Math.atan2(s[1] - C[1], s[0] - C[0]) + (rand() < 0.5 ? 1 : -1) * (0.45 + rand() * 0.7);
    const pts = [s];
    const len = D * (0.015 + rand() * 0.05);
    for (let q = 1; q <= 3; q++) {
      an += (rand() - 0.5) * 0.5;
      const l = pts[q - 1];
      pts.push([l[0] + Math.cos(an) * (len / 3), l[1] + Math.sin(an) * (len / 3)]);
    }
    branches.push({ pts, r: r0, w: 0.8 + rand() * 1.2 });
  }
  // zona remuk: serpih kecil di sekitar titik hantaman
  const crush = Array.from({ length: 40 }, () => {
    const an = rand() * TAU;
    const r = D * rand() * 0.028;
    const l = D * (0.002 + rand() * 0.008);
    const b = an + (rand() - 0.5) * 2;
    const x = C[0] + Math.cos(an) * r;
    const y = C[1] + Math.sin(an) * r;
    return [x, y, x + Math.cos(b) * l, y + Math.sin(b) * l];
  });
  // sel kepingan: irisan antar dua retak radial, dipotong di jarak cincin
  const cells = [];
  for (let i = 0; i < N; i++) {
    const cs = cut[i].sort((x, y) => x - y);
    for (let j = 1; j < cs.length; j++) {
      const rA = cs[j - 1];
      const rB = cs[j];
      if (rB - rA < D * 0.01) continue;
      const poly = [];
      const steps = 3;
      for (let s = 0; s <= steps; s++) poly.push(at(i, lerp(rA, rB, s / steps)));
      for (let s = steps; s >= 0; s--) poly.push(at(i + 1, lerp(rA, rB, s / steps)));
      if (rA === 0) poly.splice(poly.length - 1, 1);
      const cx = poly.reduce((v, p) => v + p[0], 0) / poly.length;
      const cy = poly.reduce((v, p) => v + p[1], 0) / poly.length;
      cells.push({ poly, cx, cy, lv: j, r: (rA + rB) / 2, shade: 43.5 + rand() * 6, tone: rand(), spin: (rand() - 0.5) * 1.8, tilt: rand() * TAU, sheen: rand() });
    }
  }
  // segmen datar (untuk cahaya bocor & mode lain)
  const segs = [];
  rays.forEach((ry) => {
    for (let k = 1; k < ry.pts.length; k++) segs.push({ a: ry.pts[k - 1], b: ry.pts[k], w: ry.w * (1 - ry.pts[k][2] / far) + 0.5 });
  });
  rings.forEach((g) => {
    segs.push({ a: g.a, b: g.m, w: g.w });
    segs.push({ a: g.m, b: g.b, w: g.w });
  });
  return { C, D, far, rays, rings, branches, crush, cells, segs };
}

// Menutup intro. Kelas no-wipe mencegah wipe bawaan halaman ikut berjalan lagi sesudahnya.
function endIntro() {
  const root = document.documentElement;
  root.classList.add("no-wipe");
  root.classList.remove("intro");
  try {
    sessionStorage.setItem("p5:intro", "1");
  } catch {}
}

// Halaman dibuka tanpa intro (refresh / kunjungan berikutnya di tab yang sama): intro tidak tampil lagi,
// jadi musik tema dinyalakan dari sini. Browser hanya mengizinkan suara otomatis kalau situsnya sudah
// "dipercaya"; kalau ditolak, musik menyusul di interaksi pertama (klik / tombol / sentuh).
// Musik bawaan MATI (supaya perekrut tidak perlu mematikan dulu); menyala hanya kalau pengunjung menyalakannya.
const musicMuted = () => {
  try {
    return sessionStorage.getItem("p5:bgm-off") === "1";
  } catch {
    return false;
  }
};

function autoBgm(theme) {
  const a = sharedAudio();
  if (!a || !theme) return;
  if (a.src && !a.paused) return; // sudah berjalan (pindah halaman tanpa reload)
  try {
    if (sessionStorage.getItem("p5:bgm-off") === "1") return; // pengunjung sengaja mematikan musik
  } catch {}
  let vol = MUSIC_VOL;
  let file = theme;
  try {
    const pf = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
    if (pf && pf.v === 2 && typeof pf.vol === "number") vol = pf.vol;
  } catch {}
  let stopped = false;
  let fade = 0;
  const EVENTS = ["pointerdown", "pointerup", "click", "keydown", "touchend"];
  const off = () => EVENTS.forEach((e) => window.removeEventListener(e, onGesture, true));
  const play = () => {
    if (stopped) return Promise.resolve();
    if (!samePath(a, file)) a.src = file;
    a.muted = false;
    a.volume = 0;
    return a.play().then(() => {
      off();
      // masuk pelan-pelan
      const t0 = performance.now();
      const step = (now) => {
        if (stopped || a.paused) return;
        const k = Math.max(0, Math.min(1, (now - t0) / 1800)); // stempel rAF bisa sedikit lebih awal dari t0
        a.volume = vol * k;
        if (k < 1) fade = requestAnimationFrame(step);
      };
      fade = requestAnimationFrame(step);
    });
  };
  function onGesture(e) {
    if (e.target?.closest?.("[data-bgm]")) return off(); // tombol Jukebox mengurus sendiri
    if (!a.paused && !a.muted) return off();
    play().catch(() => {});
  }
  EVENTS.forEach((e) => window.addEventListener(e, onGesture, true));
  play().catch(() => {});
  return () => {
    stopped = true;
    cancelAnimationFrame(fade);
    off();
  };
}

export default function Intro({ cue = null, theme = null }) {
  // opening bisa diputar ulang dari menu M ("Opening"): efek intro dijalankan lagi (run + 1) lalu langsung go()
  const [run, setRun] = useState(0);
  const replay = useRef(false);
  const ref = useRef(null);
  const wrap = useRef(null);
  const ctl = useRef(null);
  const src = cue?.src;
  const at = cue?.at;

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("intro")) return autoBgm(theme);
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    // dibatasi supaya animasi tetap ringan; mode ringan (HP lemah / browser in-app) pakai resolusi lebih kecil
    let dpr = Math.min(window.devicePixelRatio || 1, root.classList.contains("lite") ? 0.85 : 1.25);
    let audLast = -1;
    let audPerf = performance.now();
    window.addEventListener(
      "vea:lite",
      () => {
        if (dead || dpr <= 0.85) return;
        dpr = 0.85;
        if (running) size();
      },
      { once: true }
    );
    const P0 = src ? at - T.art : -1; // posisi lagu saat t = 0
    let W = 0;
    let H = 0;
    let G = null;
    let U = 1;
    let raf = 0;
    let outTimer = 0;
    let waitTimer = 0;
    let dead = false;
    let running = false;
    let exiting = false;
    let unlocked = !!navigator.userActivation?.hasBeenActive;
    let musicOn = false;
    let lateMusic = false;
    let baseVol = MUSIC_VOL;
    let assets = false;
    let aPerf = 0;
    let aT = 0;
    let sfxBuf = null;
    let sfxNode = null;
    let sfxGain = null;
    let puffs = [];
    let smears = [];
    let flashes = [];
    let panels = [];
    const imgs = {};
    let darkCut = null;
    let stars = [];
    let coffinsArr = [];
    let greenCut = null;
    let sinkCut = null;
    let sinkGlow = null;
    let blueGlow = null;
    let blueCut = null;
    let plume = [];
    let snow = [];
    let city = [];
    const audio = src && P0 >= 0 ? sharedAudio() : null;
    let target = null; // section tujuan yang dipilih di menu pembuka
    let startAt = 0; // detik opening tempat mulai (MENU_START bila dibuka dari menu)
    // video siap di frame awal (sudah di-seek), paling lama ditunggu 1,5 detik
    const vidPrimed = () =>
      new Promise((res) => {
        if (!vid) return res();
        const ok = () => vidOk && vid.readyState >= 2 && !vid.seeking;
        if (ok()) return res();
        const t = setTimeout(res, 1500);
        const check = () => {
          if (ok()) {
            clearTimeout(t);
            vid.removeEventListener("seeked", check);
            vid.removeEventListener("loadeddata", check);
            res();
          }
        };
        vid.addEventListener("seeked", check);
        vid.addEventListener("loadeddata", check);
      });
    // Pilih "Mulai" = opening penuh sampai nama besar. Pilih section lain = opening dipotong tepat saat kaca pecah
    // (setelah impact frames, sebelum nama muncul) lalu langsung masuk ke section itu.
    const toSection = () => !!target && target !== "#home";
    const cutAt = () => (OPENING === "abyss" && toSection() ? AB.reveal - 0.02 : T.out);
    // buka halaman tepat di section yang dipilih (dipanggil saat opening mulai memudar & saat selesai)
    function jump() {
      if (!target || target === "#home") return;
      const el = document.querySelector(target);
      if (!el) return;
      el.scrollIntoView({ block: "start", behavior: "instant" });
      try {
        history.replaceState(null, "", target);
      } catch {}
    }

    /* ----- aset ----- */
    const load = (url) =>
      new Promise((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = url;
      });
    // pendar di sekeliling gambar, dibuat sekali (shadowBlur tiap frame berat sekali di gambar besar)
    const glowOf = (img, col, blur) => {
      const pad = blur * 2;
      const c = document.createElement("canvas");
      c.width = img.width + pad * 2;
      c.height = img.height + pad * 2;
      const x = c.getContext("2d");
      const off = c.width + 50;
      x.shadowColor = col;
      x.shadowBlur = blur;
      x.shadowOffsetX = off;
      x.drawImage(img, pad - off, pad);
      x.drawImage(c, 0, 0); // pertebal
      return { c, pad };
    };
    const ready = Promise.all([load("/oc-blue.jpg"), load("/oc-cut-blue.webp")]).then(([oc, cut]) => {
      imgs.oc = oc;
      imgs.cut = cut;
      if (cut) {
        const c = document.createElement("canvas");
        c.width = cut.width;
        c.height = cut.height;
        const x = c.getContext("2d");
        x.drawImage(cut, 0, 0);
        x.globalCompositeOperation = "source-atop";
        x.fillStyle = "rgba(0, 0, 0,0.86)";
        x.fillRect(0, 0, c.width, c.height);
        darkCut = c;
        const g2 = document.createElement("canvas");
        g2.width = cut.width;
        g2.height = cut.height;
        const gx = g2.getContext("2d");
        gx.drawImage(cut, 0, 0);
        gx.globalCompositeOperation = "source-atop";
        gx.fillStyle = "rgba(20,110,60,0.18)";
        gx.fillRect(0, 0, g2.width, g2.height);
        greenCut = g2;
        // versi untuk adegan bawah air: siluet biru gelap & versi terang, bagian pinggang memudar
        const tinted = (col) => {
          const c3 = document.createElement("canvas");
          c3.width = cut.width;
          c3.height = cut.height;
          const x3 = c3.getContext("2d");
          x3.drawImage(cut, 0, 0);
          x3.globalCompositeOperation = "source-atop";
          x3.fillStyle = col;
          x3.fillRect(0, 0, c3.width, c3.height);
          x3.globalCompositeOperation = "destination-in";
          const fg = x3.createLinearGradient(0, 0, 0, c3.height);
          fg.addColorStop(0.68, "rgba(0,0,0,1)");
          fg.addColorStop(0.97, "rgba(0,0,0,0)");
          x3.fillStyle = fg;
          x3.fillRect(0, 0, c3.width, c3.height);
          return c3;
        };
        sinkCut = tinted("rgba(3,14,52,0.78)");
        blueCut = tinted("rgba(20,80,220,0.16)");
        sinkGlow = glowOf(sinkCut, "#5ee7ff", 44);
        blueGlow = glowOf(blueCut, "#5ee7ff", 50);
      }
      if (cut) {
        const mk = () => {
          const c = document.createElement("canvas");
          c.width = cut.width;
          c.height = cut.height;
          const x = c.getContext("2d");
          x.drawImage(cut, 0, 0);
          return [c, x];
        };
        const [sc, sx] = mk();
        sx.globalCompositeOperation = "source-atop";
        sx.fillStyle = "#03124a";
        sx.fillRect(0, 0, sc.width, sc.height);
        imgs.sil = sc;
        const [dc, dx] = mk();
        try {
          const d = dx.getImageData(0, 0, dc.width, dc.height);
          const p = d.data;
          const STOPS = [[2, 12, 46], [11, 63, 214], [61, 139, 255], [191, 230, 255], [250, 254, 255]];
          for (let i = 0; i < p.length; i += 4) {
            const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
            const s = STOPS[Math.min(4, Math.floor(Math.pow(l, 0.85) * 5))];
            p[i] = s[0];
            p[i + 1] = s[1];
            p[i + 2] = s[2];
          }
          dx.putImageData(d, 0, 0);
        } catch {}
        imgs.duo = dc;
      }
      assets = true;
    });
    // 24 frame animasi karakter (rambut, tangan, jas bergerak) untuk adegan tenggelam & akhir
    let vid = null;
    let vidOk = false;
    // cut-in mata karakter (gaya summon P3R): tampil di pita, lalu berubah jadi mata jam di kick ketiga
    let cutin = null;
    if (OPENING_MODE === "abyss") {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => (cutin = im);
      im.src = "/opening/cutin-eyes.webp";
    }
    if (OPENING_MODE === "abyss") {
      try {
        vid = document.createElement("video");
        vid.muted = true;
        vid.playsInline = true;
        vid.setAttribute("playsinline", "");
        vid.setAttribute("muted", "");
        vid.preload = "auto";
        vid.addEventListener("loadeddata", () => {
          vidOk = true;
          // siapkan frame tempat opening dimulai dari menu (karakter sudah di dalam air)
          try {
            vid.currentTime = Math.max(0, 1 + (MENU_START - AB.splash) * AB.rate);
          } catch {}
        });
        vid.src = "/opening/abyss.mp4";
        vid.load();
      } catch {
        vid = null;
      }
    }
    const SINK_N = OPENING_MODE === "abyss" ? 0 : 24;
    const sinkFrames = [];
    const blueFrames = [];
    const tintFrame = (img, col) => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0);
      x.globalCompositeOperation = "source-atop";
      x.fillStyle = col;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = "destination-in";
      const fg = x.createLinearGradient(0, 0, 0, c.height);
      fg.addColorStop(0.68, "rgba(0,0,0,1)");
      fg.addColorStop(0.97, "rgba(0,0,0,0)");
      x.fillStyle = fg;
      x.fillRect(0, 0, c.width, c.height);
      return c;
    };
    for (let i = 0; i < SINK_N; i++) {
      load(`/oc-sink/f${String(i).padStart(2, "0")}.webp`).then((img) => {
        if (!img || dead) return;
        sinkFrames[i] = tintFrame(img, "rgba(3,14,52,0.78)");
        blueFrames[i] = tintFrame(img, "rgba(20,80,220,0.16)");
      });
    }
    // relief 2.5D (ilustrasi di permukaan berkedalaman): three.js dimuat belakangan, intro tidak menunggu
    let rf = null;
    (OPENING_MODE === "abyss" ? Promise.reject() : Promise.all([import("three"), import("../lib/relief"), ready]))
      .then(([THREE, mod]) => {
        if (dead || !imgs.cut) return;
        try {
          rf = mod.createRelief(THREE, window.innerWidth < 700 ? 600 : 860, imgs.cut);
        } catch {
          rf = null; // WebGL tidak tersedia: tetap 2D
        }
      })
      .catch(() => {});
    const frameAt = (arr, t, fps, fallback) => arr[Math.floor(t * fps) % SINK_N] || fallback;
    const seek = () => {
      try {
        audio.currentTime = P0 + startAt;
      } catch {}
    };
    if (audio) {
      audio.muted = true;
      // volume dasar: pakai setelan Jukebox bila pengunjung pernah mengaturnya, kalau belum pakai bawaan 40%
      try {
        const pf = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
        if (pf && pf.v === 2 && typeof pf.vol === "number") baseVol = pf.vol;
      } catch {}
      audio.volume = 0; // envelope() di frame() yang mengatur naik-turunnya tiap tick
      audio.preload = "auto";
      audio.src = src;
      audio.addEventListener("loadedmetadata", seek, { once: true });
      audio.load();
    }
    if (isSfxOn()) {
      fetch("/sfx/intro.mp3")
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((b) => {
          const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
          return b && OC ? new OC(2, 1, 44100).decodeAudioData(b) : null;
        })
        .then((b) => (sfxBuf = b))
        .catch(() => {});
    }

    /* ----- ukuran + geometri ----- */
    function size() {
      W = window.innerWidth;
      H = window.innerHeight;
      U = Math.min(W, H * 1.78) / 1280;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      G = buildGlass(W, H, rng(23));
      cardCv = null;
      const r = rng(5);
      puffs = Array.from({ length: 13 }, (_, i) => ({
        x: W * (0.2 + (i / 12) * 0.36 + (r() - 0.5) * 0.03),
        y: H * (0.7 + r() * 0.04),
        r: H * (0.035 + r() * 0.03),
        t: 0.7 + r() * 0.22,
        blobs: Array.from({ length: 6 }, () => ({ a: r() * TAU, d: 0.3 + r() * 0.7, s: 0.45 + r() * 0.55, j: Array.from({ length: 9 }, () => r()) })),
      }));
      snap = null;
      const r4 = rng(77);
      stars = Array.from({ length: 90 }, () => ({ x: r4(), y: r4(), s: 1 + r4() * 1.6, ph: r4() * 6 }));
      const r7 = rng(55);
      plume = Array.from({ length: 60 }, () => {
        const a = Math.PI * (0.15 + r7() * 0.7);
        const sp = 0.05 + r7() * 0.2;
        return { vx: Math.cos(a) * sp * 0.6, vy: Math.sin(a) * sp * 1.4, r: 2 + r7() * r7() * 10, rise: 0.05 + r7() * 0.12, ph: r7() * 6, d: r7() * 0.25 };
      });
      snow = Array.from({ length: 80 }, () => ({ x: r7(), y: r7(), s: 1 + r7() * 2, ph: r7() * 6 }));
      city = [];
      coffinsArr = Array.from({ length: 16 }, () => {
        const x = W * (0.02 + r4() * 0.96);
        return { x, s: 0.7 + r4() * 0.6, t: T.crack + 0.25 + (x / W) * 1.0 + r4() * 0.1 };
      }).filter((c) => Math.abs(c.x - W * 0.5) > W * 0.06);
      const u = Math.min(W, H * 1.78) / 1280;
      [0, 1].forEach((layer) => {
        let x = -W * 0.05;
        while (x < W * 1.1) {
          const w = W * (layer ? 0.045 + r4() * 0.06 : 0.03 + r4() * 0.045);
          const h = H * (layer ? 0.1 + r4() * r4() * 0.32 : 0.2 + r4() * 0.25);
          if (layer && Math.abs(x + w / 2 - W * 0.5) < W * 0.08) {
            x += w;
            continue;
          }
          const win = [];
          const ww = (layer ? 5 : 3.5) * u;
          const wh = (layer ? 7 : 5) * u;
          for (let yy = 8 * u; yy < h - wh; yy += wh * 1.9)
            for (let xx = 5 * u; xx < w - ww - 3 * u; xx += ww * 2.1)
              if (r4() < 0.42) win.push({ x: xx, y: yy, w: ww, h: wh, off: T.crack + 0.15 + ((x + xx) / W) * 1.0 + r4() * 0.18 });
          city.push({ layer, x, w, h, win });
          x += w + W * 0.003;
        }
      });
      // sapuan tinta hitam
      const r2 = rng(91);
      smears = [];
      for (let t = T.attack; t < T.giant - 0.05; t += 0.055 + r2() * 0.05) {
        const a = r2() * TAU;
        const cx = W * (0.25 + r2() * 0.5);
        const cy = H * (0.25 + r2() * 0.5);
        const L = Math.hypot(W, H) * (0.45 + r2() * 0.4);
        smears.push({
          t,
          dur: 0.13 + r2() * 0.1,
          a: [cx - Math.cos(a) * L * 0.5, cy - Math.sin(a) * L * 0.5],
          b: [cx + Math.cos(a) * L * 0.5, cy + Math.sin(a) * L * 0.5],
          bend: (r2() - 0.5) * 0.5,
          w: H * (0.05 + r2() * r2() * 0.26),
          fig: r2() < 0.4,
          claw: r2() < 0.45,
          seed: Math.floor(r2() * 1e6) + 1,
        });
      }
      const r3 = rng(404);
      flashes = HITS.map((t, i) => {
        const strong = STRONG.has(t);
        return {
          t,
          x: W * (0.12 + r3() * 0.76),
          y: H * (0.12 + r3() * 0.76),
          L: H * (strong ? 0.5 + r3() * 0.35 : 0.2 + r3() * 0.22),
          rot: r3() < 0.45 ? 0 : r3() * 1.5,
          six: r3() < 0.25,
          ring: i % 2 === 0 || strong,
          orb: r3() < 0.5,
          seed: 1000 + i * 17,
          strong,
        };
      });
      // panel kolase: poligon (0..1) + titik fokus pada ilustrasi + zoom + rotasi
      panels = [
        { p: [[-0.02, -0.02], [0.31, -0.02], [0.285, 0.47], [0.13, 0.545], [-0.02, 0.5]], f: [930, 262], z: 1.7, r: -0.12 },
        { p: [[0.36, -0.02], [0.665, -0.02], [0.7, 0.22], [0.52, 0.37], [0.4, 0.3]], f: [1190, 300], z: 1.15, r: 0.22 },
        { p: [[0.675, 0.3], [0.8, 0.07], [1.02, 0.12], [1.02, 1.02], [0.76, 1.02], [0.625, 0.66]], f: [900, 330], z: 1.45, r: 0.05 },
        { p: [[0.215, 0.6], [0.555, 0.52], [0.6, 0.92], [0.34, 1.01], [0.16, 0.84]], f: [1030, 520], z: 1.9, r: -0.2 },
      ].map((q) => {
        const poly = q.p.map(([x, y]) => [x * W, y * H]);
        return { ...q, poly, cx: poly.reduce((s, v) => s + v[0], 0) / poly.length, cy: poly.reduce((s, v) => s + v[1], 0) / poly.length };
      });
    }

    /* ----- pembantu gambar ----- */
    const fillAll = (c) => {
      ctx.fillStyle = c;
      ctx.fillRect(-W, -H, W * 3, H * 3);
    };
    const path = (poly) => {
      ctx.beginPath();
      poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
    };
    function artRect(zoom = 1) {
      const s = Math.max(W / ART.w, H / ART.h) * zoom;
      return { s, x: -(ART.w * s - W) * ART.fx, y: -(ART.h * s - H) * 0.5 };
    }
    function drawArt(zoom = 1) {
      if (!imgs.oc) return fillAll(RED);
      const a = artRect(zoom);
      ctx.drawImage(imgs.oc, a.x, a.y, ART.w * a.s, ART.h * a.s);
    }
    function drawCut(img, zoom = 1, dy = 0) {
      if (!img) return;
      const a = artRect(zoom);
      ctx.drawImage(img, a.x + ART.cut.x * a.s, a.y + ART.cut.y * a.s + dy, ART.cut.w * a.s, ART.cut.h * a.s);
    }

    /* ===== Midnight: kota biru -> 00:00 -> lampu padam, langit hijau -> menara tumbuh -> kaca pecah ===== */
    const BASE = 0.86; // garis dasar kota (proporsi tinggi layar)
    const M = () => Math.min(W, H);
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => {
      const A = hex(a);
      const B = hex(b);
      return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`;
    };
    // seberapa jauh dunia sudah berubah jadi Dark Hour (0 biru normal, 1 hijau penuh)
    const dark = (t) => (t < T.shatter ? 0.55 * easeIO(seg(t, T.crack + 0.1, T.shatter)) : 0.55 + 0.45 * easeOut(seg(t, T.shatter, T.shatter + 0.12)));
    const camY = (t) => easeIO(seg(t, T.attack, T.giant + 0.2)) * H * 0.62;
    function crackP(t) {
      const step = (a, from, to) => from + (to - from) * easeOut(seg(t, a, a + 0.09));
      if (t < T.land) return 0;
      if (t < T.stand) return step(T.land, 0, 0.3);
      if (t < T.snap) return step(T.stand, 0.3, 0.6);
      return step(T.snap, 0.6, 1);
    }

    function skyMoon(t, d) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, mix("#030d2c", "#010d07", d));
      g.addColorStop(0.65, mix("#0b2f7a", "#0b3b22", d));
      g.addColorStop(1, mix("#123f99", "#145232", d));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(220,240,255,${0.5 * (1 - d)})`;
      stars.forEach((s) => {
        ctx.globalAlpha = (0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + s.ph))) * (1 - d);
        ctx.fillRect(s.x * W, s.y * H * 0.7, s.s * U, s.s * U);
      });
      ctx.globalAlpha = 1;
      const r = M() * lerp(0.08, 0.16, seg(t, 0, T.giant)) * (1 + 0.4 * seg(t, T.red2, T.flash));
      const mx = W * 0.5;
      const my = H * 0.24 + camY(t) * 0.28;
      const halo = ctx.createRadialGradient(mx, my, r * 0.8, mx, my, r * 4);
      halo.addColorStop(0, d > 0.5 ? `rgba(120,255,170,${0.25 + 0.3 * d})` : "rgba(150,200,255,0.25)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);
      const dg = ctx.createRadialGradient(mx - r * 0.3, my - r * 0.3, r * 0.1, mx, my, r);
      dg.addColorStop(0, mix("#f6fbff", "#f0fff4", d));
      dg.addColorStop(1, mix("#9fc4ff", "#6ef0a4", d));
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, TAU);
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.fillStyle = `rgba(${d > 0.5 ? "30,130,80" : "60,100,180"},0.18)`;
      [[-0.35, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.4, -0.35, 0.09]].forEach(([x, y, k]) => {
        ctx.beginPath();
        ctx.arc(mx + x * r, my + y * r, k * r, 0, TAU);
        ctx.fill();
      });
      return { mx, my, r };
    }

    function buildings(t, d, layer) {
      const by = H * BASE;
      const pan = -t * W * 0.006 * (layer ? 1 : 0.5);
      const body = layer ? mix("#04102e", "#010704", d) : mix("#0a2257", "#03140b", d);
      const edge = mix("#2a5bbf", "#2fbf6e", d);
      const lit = layer ? "#cfe9ff" : "#8fb8f0";
      city.forEach((b) => {
        if (b.layer !== layer) return;
        const x = b.x + pan;
        ctx.fillStyle = body;
        ctx.fillRect(x, by - b.h, b.w, b.h + H);
        ctx.fillStyle = edge;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x, by - b.h, b.w, 1.5 * U);
        ctx.globalAlpha = 1;
        ctx.fillStyle = lit;
        b.win.forEach((w) => {
          if (t >= w.off) return;
          const f = t > w.off - 0.05 ? 0.4 : 1; // kedip sekali sebelum padam
          ctx.globalAlpha = f * (layer ? 0.9 : 0.6);
          ctx.fillRect(x + w.x, by - b.h + w.y, w.w, w.h);
        });
        ctx.globalAlpha = 1;
      });
    }

    // menara sekolah dengan jam; saat Dark Hour bagian atasnya tumbuh jadi menara bertingkat
    function tower(t, d) {
      const by = H * BASE;
      const tw = Math.max(W * 0.085, H * 0.07);
      const th = H * 0.34;
      const x = W * 0.5;
      ctx.fillStyle = mix("#050f2a", "#010604", d);
      ctx.fillRect(x - tw / 2, by - th, tw, th + H);
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.6, by - th);
      ctx.lineTo(x, by - th - tw * 0.55);
      ctx.lineTo(x + tw * 0.6, by - th);
      ctx.fill();
      // tingkat-tingkat menara, satu per dentuman: makin ke atas makin ramping sampai jadi puncak runcing
      let top = by - th - tw * 0.2;
      let n = 0;
      HITS.forEach((h) => t >= h && n++);
      const N = HITS.length;
      for (let i = 0; i < n; i++) {
        const k = easeOut(seg(t, HITS[i], HITS[i] + 0.1));
        const taper = 1 - i / N;
        const bh = H * (0.04 + 0.012 * taper) * (i % 4 === 3 ? 0.55 : 1);
        const wBot = tw * (0.35 + 1.05 * taper) * (i % 4 === 3 ? 1.35 : 1);
        const wTop = tw * (0.35 + 1.05 * (1 - (i + 1) / N)) * (i % 4 === 3 ? 1.1 : 0.94);
        const off = Math.sin(i * 0.9) * tw * 0.05 * taper;
        const y = top - bh * k;
        const g = ctx.createLinearGradient(x - wBot / 2, 0, x + wBot / 2, 0);
        g.addColorStop(0, "#020d07");
        g.addColorStop(0.5, "#0a2a19");
        g.addColorStop(1, "#010604");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - wBot / 2 + off, top);
        ctx.lineTo(x - wTop / 2 + off, y);
        ctx.lineTo(x + wTop / 2 + off, y);
        ctx.lineTo(x + wBot / 2 + off, top);
        ctx.closePath();
        ctx.fill();
        const hot = 1 - seg(t, HITS[i], HITS[i] + 0.35);
        ctx.strokeStyle = `rgba(110,240,164,${0.35 + 0.65 * hot})`;
        ctx.lineWidth = (1 + hot * 1.5) * U;
        ctx.beginPath();
        ctx.moveTo(x - wTop / 2 + off, y);
        ctx.lineTo(x + wTop / 2 + off, y);
        ctx.stroke();
        if (i % 4 === 3) {
          // cincin bergerigi
          ctx.fillStyle = "#020d07";
          for (let s2 = -3; s2 <= 3; s2++) {
            const sx = x + off + (s2 / 3) * wBot * 0.5;
            ctx.beginPath();
            ctx.moveTo(sx - tw * 0.03, top);
            ctx.lineTo(sx + s2 * tw * 0.02, top + bh * 0.9);
            ctx.lineTo(sx + tw * 0.03, top);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = `rgba(110,240,164,${0.35 + 0.5 * hot})`;
          for (let s2 = -1; s2 <= 1; s2++) ctx.fillRect(x + off + s2 * wTop * 0.25 - U, y + bh * 0.25 * k, 2 * U, bh * 0.45 * k);
        }
        top = y;
      }
      if (n === N) {
        // puncak runcing
        ctx.fillStyle = "#020d07";
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.18, top);
        ctx.lineTo(x, top - H * 0.09);
        ctx.lineTo(x + tw * 0.18, top);
        ctx.fill();
      }
      // jam
      const cy = by - th * 0.78;
      const cr = tw * 0.32;
      ctx.beginPath();
      ctx.arc(x, cy, cr, 0, TAU);
      ctx.fillStyle = mix("#dceaff", "#c8ffe0", d);
      ctx.shadowColor = d > 0.5 ? "#6ef0a4" : "#9fc4ff";
      ctx.shadowBlur = 14 * U;
      ctx.fill();
      ctx.shadowBlur = 0;
      const sec = t < T.crack ? 57 + Math.min(2, Math.floor(seg(t, 0, T.crack) * 3)) : 60;
      const hand = (a, l, w) => {
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x + Math.sin(a) * cr * l, cy - Math.cos(a) * cr * l);
        ctx.lineWidth = w * U;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#041030";
        ctx.stroke();
      };
      hand(-0.002, 0.5, 3);
      hand(t < T.crack ? -0.02 : 0, 0.78, 2);
      hand((sec / 60) * TAU, 0.85, 1);
      // denyut saat 00:00
      const q = seg(t, T.crack, T.crack + 0.7);
      if (q > 0 && q < 1) {
        ctx.beginPath();
        ctx.arc(x, cy, cr + easeOut(q) * M() * 0.6, 0, TAU);
        ctx.strokeStyle = `rgba(150,255,190,${(1 - q) * 0.8})`;
        ctx.lineWidth = 3 * U;
        ctx.stroke();
      }
    }

    function timeText(t, d) {
      const s = t < T.crack ? `23:59:${57 + Math.min(2, Math.floor(seg(t, 0, T.crack) * 3))}` : "00:00:00";
      const fs = clamp(M() * 0.045, 16, 34);
      ctx.save();
      ctx.globalAlpha = easeOut(seg(t, 0.05, 0.3)) * (1 - seg(t, T.attack, T.attack + 0.3));
      ctx.font = `700 ${fs}px "Courier New", monospace`;
      ctx.fillStyle = t < T.crack ? "#dceaff" : "#9dffc4";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12 * U;
      ctx.fillText(s, W * 0.05, H * 0.1);
      if (t >= T.crack) {
        ctx.font = `700 ${fs * 0.5}px "Courier New", monospace`;
        ctx.fillText("DARK HOUR", W * 0.05, H * 0.1 + fs * 0.9);
      }
      ctx.restore();
    }

    // Retak kaca digambar berlapis supaya terasa seperti kaca sungguhan:
    // bayangan gelap tipis (kedalaman), pendar cyan (cahaya terbias), inti putih yang menipis ke ujung,
    // kilau faset di tiap keping, dan bubuk kaca putih di titik hantaman. p = 0..1 (seberapa jauh retak menjalar).
    function cracks(p) {
      if (p <= 0) return;
      const reach = G.far * p;
      const C = G.C;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // faset kepingan: tiap keping memantulkan cahaya sedikit berbeda
      G.cells.forEach((c) => {
        if (c.r > reach * 0.92) return;
        const k = 1 - c.r / G.far;
        path(c.poly);
        const an = c.tilt;
        const gx = Math.cos(an) * M() * 0.12;
        const gy = Math.sin(an) * M() * 0.12;
        const g = ctx.createLinearGradient(c.cx - gx, c.cy - gy, c.cx + gx, c.cy + gy);
        const hi = 0.05 + 0.16 * c.sheen * k;
        g.addColorStop(0, `rgba(230,250,255,${hi})`);
        g.addColorStop(0.5, "rgba(230,250,255,0)");
        g.addColorStop(1, `rgba(0,6,24,${0.1 + 0.12 * (1 - c.sheen)})`);
        ctx.fillStyle = g;
        ctx.fill();
      });
      const stroke = (pts, w, upto) => {
        // gambar polyline sampai jarak "upto" dari pusat (ujung terakhir dipotong halus)
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) {
          const r1 = pts[k][2] ?? Math.hypot(pts[k][0] - C[0], pts[k][1] - C[1]);
          if (r1 > upto) {
            const r0 = pts[k - 1][2] ?? Math.hypot(pts[k - 1][0] - C[0], pts[k - 1][1] - C[1]);
            const q = clamp((upto - r0) / (r1 - r0 || 1), 0, 1);
            ctx.lineTo(lerp(pts[k - 1][0], pts[k][0], q), lerp(pts[k - 1][1], pts[k][1], q));
            break;
          }
          ctx.lineTo(pts[k][0], pts[k][1]);
        }
      };
      const passes = (draw, w) => {
        // 1) bayangan kedalaman, 2) pendar cyan, 3) inti putih, 4) garis pantul tipis di sisi
        ctx.save();
        ctx.translate(1.3 * U, 1.6 * U);
        draw();
        ctx.strokeStyle = "rgba(0,8,26,0.55)";
        ctx.lineWidth = w * 1.7 * U;
        ctx.stroke();
        ctx.restore();
        draw();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(94,231,255,0.22)";
        ctx.lineWidth = w * 4.5 * U;
        ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = "rgba(246,253,255,0.96)";
        ctx.lineWidth = w * U;
        ctx.stroke();
        ctx.save();
        ctx.translate(-1.2 * U, -1 * U);
        draw();
        ctx.strokeStyle = "rgba(190,240,255,0.35)";
        ctx.lineWidth = Math.max(0.6, w * 0.35) * U;
        ctx.stroke();
        ctx.restore();
      };
      // retak radial menipis ke luar: digambar per potongan supaya tebalnya berkurang
      G.rays.forEach((ry) => {
        const pts = ry.pts;
        for (let k = 1; k < pts.length; k++) {
          if (pts[k - 1][2] > reach) break;
          const w = ry.w * Math.pow(1 - pts[k][2] / G.far, 0.7) + 0.6;
          passes(() => stroke([pts[k - 1], pts[k]], w, reach), w);
        }
      });
      // cincin cekung muncul setelah retak radial melewatinya
      G.rings.forEach((g) => {
        const k = clamp((reach - g.r) / (G.D * 0.05), 0, 1);
        if (k <= 0) return;
        const draw = () => {
          ctx.beginPath();
          ctx.moveTo(g.a[0], g.a[1]);
          const bx = lerp(g.a[0], g.b[0], k);
          const by = lerp(g.a[1], g.b[1], k);
          ctx.quadraticCurveTo(lerp(g.a[0], g.m[0], k), lerp(g.a[1], g.m[1], k), bx, by);
        };
        passes(draw, g.w);
      });
      G.branches.forEach((b) => {
        if (b.r > reach) return;
        passes(() => {
          ctx.beginPath();
          ctx.moveTo(b.pts[0][0], b.pts[0][1]);
          for (let k = 1; k < b.pts.length; k++) ctx.lineTo(b.pts[k][0], b.pts[k][1]);
        }, b.w);
      });
      // zona remuk + bubuk kaca di titik hantaman
      ctx.strokeStyle = "rgba(240,252,255,0.85)";
      ctx.lineWidth = 1 * U;
      G.crush.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(C[0], C[1], 0, C[0], C[1], G.D * (0.02 + 0.03 * p));
      g.addColorStop(0, "rgba(245,253,255,0.95)");
      g.addColorStop(0.4, "rgba(170,236,255,0.45)");
      g.addColorStop(1, "rgba(94,231,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // kilau bintang (silang tipis) di titik hantaman
      const fl = G.D * (0.05 + 0.1 * p);
      [0, Math.PI / 2, 0.6, -0.9].forEach((an, i) => {
        const len = fl * (i < 2 ? 1 : 0.45);
        const lg = ctx.createLinearGradient(C[0] - Math.cos(an) * len, C[1] - Math.sin(an) * len, C[0] + Math.cos(an) * len, C[1] + Math.sin(an) * len);
        lg.addColorStop(0, "rgba(180,240,255,0)");
        lg.addColorStop(0.5, `rgba(240,252,255,${i < 2 ? 0.8 : 0.4})`);
        lg.addColorStop(1, "rgba(180,240,255,0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = (i < 2 ? 2.2 : 1.2) * U;
        ctx.beginPath();
        ctx.moveTo(C[0] - Math.cos(an) * len, C[1] - Math.sin(an) * len);
        ctx.lineTo(C[0] + Math.cos(an) * len, C[1] + Math.sin(an) * len);
        ctx.stroke();
      });
      ctx.restore();
    }

    function midnight(t) {
      const d = dark(t);
      let shake = 0;
      [T.crack, T.shatter, T.land, T.stand, T.snap].forEach((h) => (shake = Math.max(shake, 1 - seg(t, h, h + 0.18))));
      HITS.forEach((h) => STRONG.has(h) && (shake = Math.max(shake, 0.5 * (1 - seg(t, h, h + 0.12)))));
      const push = 1 + 0.18 * easeIO(seg(t, T.red2, T.flash));
      ctx.save();
      ctx.translate(Math.sin(t * 150) * shake * U * 5, Math.cos(t * 130) * shake * U * 5);
      const mm = skyMoon(t, d);
      ctx.translate(mm.mx, mm.my);
      ctx.scale(push, push);
      ctx.translate(-mm.mx, -mm.my);
      ctx.save();
      ctx.translate(0, camY(t));
      buildings(t, d, 0);
      tower(t, d);
      buildings(t, d, 1);
      ctx.fillStyle = mix("#020a1f", "#000503", d);
      ctx.fillRect(-W, H * BASE, W * 3, H * 2);
      coffinsDraw(t, d);
      ctx.restore();
      ctx.restore();
      // tint Dark Hour + vinyet
      ctx.fillStyle = `rgba(40,255,140,${0.06 * d})`;
      ctx.fillRect(0, 0, W, H);
      const v = ctx.createRadialGradient(W / 2, H / 2, M() * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
      timeText(t, d);
      cracks(crackP(t));
      // jeda hening sesudah langit berubah
      ctx.fillStyle = `rgba(0,0,0,${0.55 * seg(t, T.shatter + 0.1, T.black + 0.1) * (1 - seg(t, T.redIn, T.attack))})`;
      ctx.fillRect(0, 0, W, H);
      // kilat di puncak menara
      const f = t < T.white ? seg(t, T.giant, T.white) : 1 - seg(t, T.white, T.red2);
      if (t >= T.giant && t < T.red2) {
        ctx.fillStyle = `rgba(225,255,235,${0.85 * f})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = `rgba(0,3,10,${1 - seg(t, 0, 0.35)})`;
      ctx.fillRect(0, 0, W, H);
    }

    let snap = null;
    function shards(t) {
      const k = seg(t, T.flash, T.flash + 0.5);
      if (k >= 1 || !snap) return;
      const e = easeOut(k);
      G.cells.forEach((c) => {
        const dx = c.cx - G.C[0];
        const dy = c.cy - G.C[1];
        ctx.save();
        ctx.globalAlpha = 1 - seg(k, 0.5, 1);
        ctx.translate(c.cx + dx * e * 1.8, c.cy + dy * e * 1.8 + e * e * H * 0.25 * c.tone);
        ctx.rotate(c.spin * e * 2);
        ctx.scale(1 - e * 0.35, 1 - e * 0.35);
        ctx.translate(-c.cx, -c.cy);
        path(c.poly);
        ctx.save();
        ctx.clip();
        ctx.drawImage(snap, 0, 0, W, H);
        ctx.restore();
        path(c.poly);
        ctx.strokeStyle = "rgba(230,255,240,0.9)";
        ctx.lineWidth = 1.5 * U;
        ctx.stroke();
        ctx.restore();
      });
    }

    // peti mati yang muncul di jalan saat lampu padam (orang biasa berubah jadi peti di Dark Hour)
    function coffinsDraw(t, d) {
      const by = H * BASE;
      coffinsArr.forEach((c) => {
        const k = easeOut(seg(t, c.t, c.t + 0.25));
        if (k <= 0) return;
        const h = H * 0.045 * c.s * k;
        const w = h * 0.42;
        const x = c.x - t * W * 0.006;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.3, by - h);
        ctx.lineTo(x + w * 0.3, by - h);
        ctx.lineTo(x + w * 0.5, by - h * 0.72);
        ctx.lineTo(x + w * 0.36, by);
        ctx.lineTo(x - w * 0.36, by);
        ctx.lineTo(x - w * 0.5, by - h * 0.72);
        ctx.closePath();
        ctx.fillStyle = "#010604";
        ctx.fill();
        ctx.strokeStyle = `rgba(110,240,164,${0.4 + 0.6 * (1 - seg(t, c.t, c.t + 0.4))})`;
        ctx.lineWidth = 1.2 * U;
        ctx.stroke();
      });
      // kabut hijau di dasar kota
      const fog = ctx.createLinearGradient(0, by - H * 0.12, 0, by + H * 0.05);
      fog.addColorStop(0, "rgba(60,200,120,0)");
      fog.addColorStop(1, `rgba(60,200,120,${0.22 * d})`);
      ctx.fillStyle = fog;
      ctx.fillRect(-W, by - H * 0.12, W * 3, H * 0.17);
    }

    function slab(txt, x, y, fs, bg, fg, p) {
      if (p <= 0) return 0;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.font = `italic 900 ${fs}px ${FONT}`;
      const tw = ctx.measureText(txt).width;
      const padX = fs * 0.32;
      const bh = fs * 1.08;
      const ox = x - (1 - p) * W * 0.12;
      ctx.translate(ox, y);
      ctx.transform(1, 0, -0.18, 1, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, (tw + padX * 2) * Math.min(1, p * 1.4), bh);
      ctx.setTransform(dpr, 0, 0, dpr, (ox + padX - 0.18 * bh * 0.6) * dpr, (y + bh * 0.82) * dpr);
      ctx.fillStyle = fg;
      ctx.fillText(txt, 0, 0);
      ctx.restore();
      return bh;
    }

    function finale(t) {
      // Dark Hour berakhir saat intro ditutup: hijau kembali ke biru, menyambung ke beranda
      const dk = 1 - easeIO(seg(t, T.out - 0.75, T.out));
      const k = easeOut(seg(t, T.flash, T.flash + 0.6));
      const zoom = lerp(1.08, 1, k);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);
      const mm = skyMoon(t, dk);
      ctx.save();
      ctx.translate(0, camY(t));
      tower(t, dk);
      ctx.restore();
      const fog = ctx.createLinearGradient(0, H * 0.55, 0, H);
      fog.addColorStop(0, "rgba(0,0,0,0)");
      fog.addColorStop(1, dk > 0.5 ? `rgba(4,30,18,${0.9 * dk})` : "rgba(4,16,46,0.9)");
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      // karakter di dalam dunia Dark Hour, dengan cahaya pinggir dari bulan
      const img = greenCut || imgs.cut;
      if (img) {
        const narrow = W < 700;
        const h = H * (narrow ? 0.7 : 1.0);
        const w = (h * img.width) / img.height;
        const cx = W * (narrow ? 0.55 : 0.68);
        const cy = H - h / 2 + (1 - k) * H * 0.08 + Math.sin(t * 1.2) * H * 0.004;
        ctx.save();
        ctx.shadowColor = dk > 0.5 ? "rgba(110,240,164,0.9)" : "rgba(94,231,255,0.9)";
        ctx.shadowBlur = 28 * U;
        ctx.globalAlpha = k;
        ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
        ctx.restore();
        const g = ctx.createLinearGradient(0, H * 0.82, 0, H);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,6,4,0.7)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // nama, gaya slab yang sama dengan hero beranda
      const fs = clamp(Math.min(W * 0.075, H * 0.1), 30, 92);
      const x0 = W * 0.05;
      const y0 = W < 700 ? H * 0.12 : H * 0.34;
      const p0 = T.plate - 0.15;
      ctx.save();
      ctx.globalAlpha = easeOut(seg(t, p0, p0 + 0.3));
      ctx.font = `700 ${fs * 0.24}px "Courier New", monospace`;
      ctx.fillStyle = dk > 0.5 ? "#9dffc4" : "#5ee7ff";
      ctx.fillText("00:00  //  PORTOFOLIO", x0, y0 - fs * 0.3);
      ctx.restore();
      let y = y0;
      [["VASSELL", "#f2fbff"], ["ENHA", "#5ee7ff"], ["ATTHAYYA", "#f2fbff"]].forEach(([txt, bg], i) => {
        const p = easeOut(seg(t, p0 + 0.05 + i * 0.09, p0 + 0.35 + i * 0.09));
        y += slab(txt, x0 + (i === 1 ? fs * 0.45 : 0), y, fs, bg, "#061a44", p) + fs * 0.1;
      });
      const r = easeOut(seg(t, p0 + 0.4, p0 + 0.7));
      if (r > 0) {
        ctx.save();
        ctx.globalAlpha = r;
        ctx.fillStyle = dk > 0.5 ? "#6ef0a4" : "#5ee7ff";
        ctx.fillRect(x0, y + fs * 0.15, fs * 3.2 * r, 3 * U);
        ctx.font = `700 ${fs * 0.26}px "Courier New", monospace`;
        ctx.fillStyle = "#f2fbff";
        ctx.fillText("FULL STACK DEVELOPER", x0, y + fs * 0.6);
        ctx.restore();
      }
      ctx.fillStyle = `rgba(233,255,241,${0.9 * (1 - seg(t, T.flash, T.flash + 0.12))})`;
      ctx.fillRect(0, 0, W, H);
    }

    /* ===== Sinking: tenggelam ke "lautan pikiran" (tema air Persona 3 Reload) ===== */
    // Ganti ke "midnight" untuk versi kota Dark Hour.
    const OPENING = OPENING_MODE;
    const SURF = 0.14; // posisi permukaan air di awal (proporsi tinggi layar)
    const fallW = (t) => H * 0.36 * easeOut(seg(t, T.crack, T.crack + 0.9)) + H * 1.15 * easeIO(seg(t, T.crack + 0.5, T.red2));
    const figSY = (t) => lerp(H * 0.1, H * 0.48, easeOut(seg(t, T.crack, T.crack + 0.9)));
    const camS = (t) => fallW(t) - (figSY(t) - H * 0.1);
    const depth = (t) => clamp(camS(t) / (H * 0.9));

    function sImg(img, cx, cy, h, rot = 0, a = 1) {
      if (!img) return;
      const w = (h * img.width) / img.height;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    function sGlow(g, img, cx, cy, h, rot, a) {
      if (!g || !img || a <= 0.01) return;
      const k = h / img.height;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, a);
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.drawImage(g.c, -(img.width / 2 + g.pad) * k, -(img.height / 2 + g.pad) * k, g.c.width * k, g.c.height * k);
      ctx.restore();
    }

    function seaBg(D) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, mix("#56b8ff", "#020a22", D));
      g.addColorStop(0.5, mix("#0d4fd6", "#01071a", D));
      g.addColorStop(1, mix("#04237a", "#000309", D));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    function rays(t, a) {
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 8; i++) {
        const x = W * (0.02 + i * 0.135) + Math.sin(t * 0.8 + i * 1.7) * W * 0.035;
        const w0 = W * (0.012 + (i % 3) * 0.01);
        const lg = ctx.createLinearGradient(0, 0, 0, H);
        lg.addColorStop(0, `rgba(200,240,255,${(0.13 + 0.07 * Math.sin(t * 1.9 + i * 2)) * a})`);
        lg.addColorStop(1, "rgba(200,240,255,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(x - w0, 0);
        ctx.lineTo(x + w0, 0);
        ctx.lineTo(x + w0 * 5 + W * 0.1, H);
        ctx.lineTo(x - w0 * 3 + W * 0.1, H);
        ctx.fill();
      }
      ctx.restore();
    }

    // permukaan dilihat dari bawah: tepi bergelombang, terang di atasnya, jaring cahaya (caustic) di bawahnya
    function surface(t) {
      const sy = H * SURF - camS(t);
      if (sy < -H * 0.35) return;
      const wave = (i) => sy + Math.sin(i * 0.55 + t * 2.4) * H * 0.01 + Math.sin(i * 1.3 - t * 3.1) * H * 0.005 + splashBump(i / 60, t);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let f = 0; f < 2; f++) {
        for (let j = 0; j < 7; j++) {
          const y0 = sy + H * (0.03 + j * 0.045);
          ctx.strokeStyle = `rgba(210,245,255,${0.18 * (1 - j / 7)})`;
          ctx.lineWidth = (2.2 - j * 0.2) * U;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const x = (i / 40) * W;
            const y = y0 + Math.sin((i / 40) * (f ? 13 : 8) + t * (f ? -2.6 : 2) + j * 1.7) * H * 0.012;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-10, -H);
      for (let i = 0; i <= 60; i++) ctx.lineTo((i / 60) * W, wave(i));
      ctx.lineTo(W + 10, -H);
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, sy - H * 0.3, 0, sy);
      sg.addColorStop(0, "#f2fbff");
      sg.addColorStop(1, "#9ddcff");
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, (i / 60) * W, wave(i));
      ctx.strokeStyle = "rgba(191,243,255,0.35)";
      ctx.lineWidth = 10 * U;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 3 * U;
      ctx.stroke();
    }
    // gelombang yang menyebar dari titik masuk
    function splashBump(x, t) {
      const dt = t - T.crack;
      if (dt < 0 || dt > 1.4) return 0;
      const d = Math.abs(x - 0.5);
      const front = dt * 0.55;
      const k = Math.exp(-Math.pow((d - front) * 14, 2)) * (1 - dt / 1.4);
      return -k * H * 0.035;
    }

    function bubble(x, y, r, a) {
      if (a <= 0.01 || r < 0.5) return;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = `rgba(200,240,255,${0.12 * a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(235,250,255,${0.7 * a})`;
      ctx.lineWidth = Math.max(0.8, r * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
      ctx.fill();
    }

    // semburan gelembung & busa saat masuk air
    function plumeDraw(t) {
      const dt = t - T.crack;
      if (dt < 0) return;
      const cam = camS(t);
      if (dt < 0.5) {
        const k = dt / 0.5;
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - k)})`;
        const y = H * SURF - cam;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI;
          ctx.beginPath();
          ctx.arc(W * 0.5 + Math.cos(a) * W * 0.06 * (0.4 + k), y + Math.sin(a) * H * 0.05 * (0.3 + k), M() * 0.018 * (1 - k * 0.6), 0, TAU);
          ctx.fill();
        }
      }
      plume.forEach((p) => {
        const age = dt - p.d;
        if (age < 0 || age > 3.2) return;
        const push = 1 - Math.exp(-3.2 * age);
        const x = W * 0.5 + p.vx * W * push + Math.sin(age * 4 + p.ph) * W * 0.008;
        const y = H * SURF + p.vy * H * push - p.rise * H * age * age - cam;
        bubble(x, y, p.r * U * (1 + age * 0.3), 1 - seg(age, 2.2, 3.2));
      });
    }

    function snowDraw(t, D) {
      const cam = camS(t);
      ctx.fillStyle = "#cfefff";
      snow.forEach((p) => {
        const span = H * 1.4;
        const y = ((((p.y * span - cam * 0.9 - t * H * 0.02) % span) + span) % span) - H * 0.2;
        const x = p.x * W + Math.sin(t * 0.7 + p.ph) * W * 0.01;
        ctx.globalAlpha = (0.15 + 0.45 * D) * (0.5 + 0.5 * Math.sin(t * 2 + p.ph));
        ctx.fillRect(x, y, p.s * U, p.s * U);
      });
      ctx.globalAlpha = 1;
    }

    // siluet yang tenggelam kepala duluan, lalu perlahan berputar dan melayang
    function diver(t, D) {
      if (t < T.crack - 0.02 || !sinkCut) return null;
      const x = W * 0.5 + Math.sin(t * 0.6) * W * 0.025;
      const y = figSY(t) + Math.sin(t * 1.1) * H * 0.01;
      const h = Math.min(H * 0.6, W * 0.75) * lerp(1, 1.25, seg(t, T.collage, T.red2));
      const rot = Math.PI + 0.22 - 1.0 * easeIO(seg(t, T.crack + 0.3, T.red2)) + Math.sin(t * 0.9) * 0.05;
      const a = 1 - 0.9 * easeIn(seg(t, T.white, T.land));
      let pulse = 0;
      HITS.forEach((hh) => STRONG.has(hh) && (pulse = Math.max(pulse, 1 - seg(t, hh, hh + 0.35))));
      pulse = Math.max(pulse, 1 - seg(t, T.giant, T.giant + 0.6));
      if (rf) {
        const S = h / rf.fill;
        const bg = ctx.createRadialGradient(x, y, 0, x, y, h * 0.6);
        bg.addColorStop(0, `rgba(94,231,255,${a * (0.2 * (1 - D * 0.5) + 0.25 * pulse)})`);
        bg.addColorStop(1, "rgba(94,231,255,0)");
        ctx.fillStyle = bg;
        ctx.fillRect(x - h, y - h, h * 2, h * 2);
        const hp = rf.render(t, { img: frameAt(sinkFrames, t, 12, sinkCut), rz: rot, tilt: 1, light: 1 - D * 0.55 + pulse * 0.7, rim: 1.4 + pulse * 1.2 });
        ctx.save();
        ctx.globalAlpha = a;
        ctx.drawImage(rf.canvas, x - S / 2, y - S / 2, S, S);
        ctx.restore();
        return { x: x - S / 2 + hp.hx * S, y: y - S / 2 + hp.hy * S, a, h };
      }
      sGlow(sinkGlow, sinkCut, x, y, h, rot, a * (0.85 * (1 - D * 0.6) + pulse * 0.6));
      sImg(frameAt(sinkFrames, t, 12, sinkCut), x, y, h, rot, a);
      // posisi kepala (untuk gelembung napas)
      const w = (h * sinkCut.width) / sinkCut.height;
      const hx = -0.03 * w;
      const hy = -0.3 * h;
      return { x: x + hx * Math.cos(rot) - hy * Math.sin(rot), y: y + hx * Math.sin(rot) + hy * Math.cos(rot), a, h };
    }

    function breath(t, head) {
      if (!head) return;
      for (let i = 0; i < 10; i++) {
        const age = (t * 0.7 + i / 10) % 1;
        const x = head.x + Math.sin(age * 9 + i) * W * 0.01;
        const y = head.y - age * H * 0.35;
        bubble(x, y, (2 + (i % 3) * 1.5) * U * (0.6 + age), head.a * (1 - age));
      }
      HITS.forEach((hh, j) => {
        const age = t - hh;
        if (age < 0 || age > 1.1) return;
        for (let i = 0; i < 4; i++) {
          const x = head.x + Math.sin(i * 2.3 + j) * W * 0.02 + Math.sin(age * 7 + i) * W * 0.006;
          const y = head.y - easeOut(age / 1.1) * H * (0.25 + i * 0.06);
          bubble(x, y, (3 + ((i + j) % 3) * 2) * U, head.a * (1 - age / 1.1));
        }
      });
      // gelombang cahaya di dentuman besar
      const q = seg(t, T.giant, T.giant + 0.9);
      if (q > 0 && q < 1) {
        const bl = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, M() * (0.3 + 0.5 * easeOut(q)));
        bl.addColorStop(0, `rgba(120,230,255,${0.35 * (1 - q)})`);
        bl.addColorStop(1, "rgba(120,230,255,0)");
        ctx.fillStyle = bl;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // mata terbuka di dasar; irisnya bermotif jam
    // o (opsional): { op, z, pupil, spin, glow } untuk mengatur mata dari luar (dipakai adegan abyss)
    // Mata-jam (desain sendiri, rujukan: close-up mata di opening P3R Reload yang irisnya berisi jam,
    // dikelilingi 12 kartu tarot di posisi angka jam). Iris berlapis: gradasi biru->cyan, serat iris,
    // cincin gigi yang berputar, angka Romawi, jarum bilah, kilau besar + garis lensa. Kelopak bergaya anime.
    function eye(t, o = null) {
      if (!o && t < T.land - 0.03) return;
      const step = (a, from, to) => from + (to - from) * easeOut(seg(t, a, a + 0.16));
      let op = step(T.land, 0, 0.06);
      if (t >= T.rise) op = step(T.rise, 0.06, 0.35);
      if (t >= T.stand) op = step(T.stand, 0.35, 0.68);
      if (t >= T.snap) op = step(T.snap, 0.68, 1);
      if (o) op = o.op;
      const pr = o ? o.pupil : 0.3;
      const cx = W / 2;
      const cy = H / 2;
      const ew = Math.min(W * 0.8, H * 0.85);
      const eh = ew * 0.26;
      const z = o ? o.z : 1 + 9 * easeIn(seg(t, T.zoom - 0.3, T.flash));
      const glow = o ? o.glow : seg(t, T.snap, T.zoom);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(z, z);
      ctx.translate(-cx, -cy);
      const top = () => {
        ctx.moveTo(cx - ew / 2, cy);
        ctx.quadraticCurveTo(cx - ew * 0.05, cy - eh * 2 * op, cx + ew / 2, cy - eh * 0.1 * op);
      };
      const shape = () => {
        ctx.beginPath();
        top();
        ctx.quadraticCurveTo(cx + ew * 0.05, cy + eh * 1.3 * op, cx - ew / 2, cy);
        ctx.closePath();
      };
      const r = eh * 0.82;
      const icy = cy - eh * 0.12;

      // 12 kartu tarot mengitari mata seperti angka jam, muncul saat mata terbuka
      const ca = easeOut(clamp((op - 0.15) / 0.6));
      if (ca > 0.01) {
        const R = ew * 0.62;
        const cw = ew * 0.064;
        const chh = cw * 1.65;
        const turn = t * 0.06;
        for (let i = 0; i < 12; i++) {
          const an = (i / 12) * TAU - Math.PI / 2 + turn;
          const px = cx + Math.cos(an) * R;
          const py = icy + Math.sin(an) * R * 0.78;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(an + Math.PI / 2);
          ctx.globalAlpha = ca * (0.6 + 0.4 * glow) * (0.8 + 0.2 * Math.sin(t * 2 + i));
          ctx.shadowColor = "rgba(94,231,255,0.8)";
          ctx.shadowBlur = 12 * U;
          const fg = ctx.createLinearGradient(0, -chh / 2, 0, chh / 2);
          fg.addColorStop(0, "#eaf8ff");
          fg.addColorStop(1, "#9cc9f0");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.roundRect(-cw / 2, -chh / 2, cw, chh, cw * 0.08);
          ctx.fill();
          ctx.shadowBlur = 0;
          // bingkai dalam navy + lambang (bulan sabit di lingkaran) + garis nama
          ctx.fillStyle = "#0a2a72";
          ctx.fillRect(-cw * 0.38, -chh * 0.42, cw * 0.76, chh * 0.72);
          ctx.strokeStyle = "#8fe4ff";
          ctx.lineWidth = 1.2 * U;
          ctx.beginPath();
          ctx.arc(0, -chh * 0.07, cw * 0.2, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = "#f6ec4a";
          ctx.beginPath();
          ctx.arc(0, -chh * 0.07, cw * 0.1, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#0a2a72";
          ctx.beginPath();
          ctx.arc(cw * 0.04, -chh * 0.08, cw * 0.09, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#0a2a72";
          ctx.fillRect(-cw * 0.3, chh * 0.34, cw * 0.6, chh * 0.05);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      ctx.save();
      shape();
      ctx.clip();
      // sklera: putih kebiruan dengan bayangan kelopak yang mengikuti lengkung (cel shading)
      const sg = ctx.createLinearGradient(0, cy - eh, 0, cy + eh);
      sg.addColorStop(0, "#d6ecff");
      sg.addColorStop(0.55, "#f4fbff");
      sg.addColorStop(1, "#c4ddf6");
      ctx.fillStyle = sg;
      ctx.fillRect(cx - ew, cy - ew, ew * 2, ew * 2);
      ctx.beginPath();
      top();
      ctx.lineTo(cx + ew / 2, cy - eh * 0.1 * op + eh * 0.42 * op);
      ctx.quadraticCurveTo(cx - ew * 0.05, cy - eh * 2 * op + eh * 0.62 * op, cx - ew / 2, cy + eh * 0.12);
      ctx.closePath();
      ctx.fillStyle = "rgba(120,160,226,0.75)";
      ctx.fill();

      // ---- iris ----
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, icy, r, 0, TAU);
      ctx.clip();
      const ig = ctx.createRadialGradient(cx, icy + r * 0.35, r * 0.05, cx, icy, r);
      ig.addColorStop(0, "#7af0ff");
      ig.addColorStop(0.35, "#2a9dff");
      ig.addColorStop(0.72, "#0d3fae");
      ig.addColorStop(1, "#04113f");
      ctx.fillStyle = ig;
      ctx.fillRect(cx - r, icy - r, r * 2, r * 2);
      // serat iris
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 96; i++) {
        const an = (i / 96) * TAU + Math.sin(i * 7.1) * 0.03;
        const a0 = r * (0.2 + 0.08 * Math.abs(Math.sin(i * 3.3)));
        const a1 = r * (0.62 + 0.3 * Math.abs(Math.sin(i * 1.7)));
        ctx.strokeStyle = `rgba(150,230,255,${0.05 + 0.08 * Math.abs(Math.sin(i * 5.7))})`;
        ctx.lineWidth = r * 0.01;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(an) * a0, icy + Math.sin(an) * a0);
        ctx.lineTo(cx + Math.cos(an) * a1, icy + Math.sin(an) * a1);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      // pupil melebar = cahaya cyan dari pusat jam
      const pg = ctx.createRadialGradient(cx, icy, 0, cx, icy, r * pr * 1.8);
      pg.addColorStop(0, `rgba(160,245,255,${0.15 + 0.8 * glow})`);
      pg.addColorStop(1, "rgba(94,231,255,0)");
      ctx.fillStyle = pg;
      ctx.fillRect(cx - r, icy - r, r * 2, r * 2);
      // duri jam di tepi iris + cincin
      const BL = "#8fe4ff";
      ctx.fillStyle = BL;
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU - Math.PI / 2;
        const w = 0.06;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(an - w) * r * 0.8, icy + Math.sin(an - w) * r * 0.8);
        ctx.lineTo(cx + Math.cos(an) * r * 0.96, icy + Math.sin(an) * r * 0.96);
        ctx.lineTo(cx + Math.cos(an + w) * r * 0.8, icy + Math.sin(an + w) * r * 0.8);
        ctx.fill();
      }
      ctx.strokeStyle = BL;
      ctx.lineWidth = r * 0.04;
      ctx.beginPath();
      ctx.arc(cx, icy, r * 0.8, 0, TAU);
      ctx.stroke();
      ctx.font = `700 ${r * 0.12}px "Times New Roman", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#eefbff";
      ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
        const an = (i / 12) * TAU - Math.PI / 2;
        ctx.save();
        ctx.translate(cx + Math.cos(an) * r * 0.67, icy + Math.sin(an) * r * 0.67);
        ctx.rotate(an + Math.PI / 2);
        ctx.scale(0.82, 1);
        ctx.fillText(n, 0, 0);
        ctx.restore();
      });
      // cincin gigi mekanis yang berputar pelan (jam di dalam mata)
      const spin = o ? o.spin : t < T.snap ? (T.snap - t) * 9 : 0;
      ctx.save();
      ctx.translate(cx, icy);
      ctx.rotate(t * 0.35 + spin * 0.05);
      ctx.strokeStyle = "rgba(170,236,255,0.7)";
      ctx.lineWidth = r * 0.014;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const an = (i / 48) * TAU;
        const rr = r * (i % 2 ? 0.5 : 0.54);
        const an2 = ((i + 1) / 48) * TAU;
        ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
        ctx.lineTo(Math.cos(an2) * rr, Math.sin(an2) * rr);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, TAU);
      ctx.stroke();
      ctx.restore();
      // bulan sabit (khas HUD Persona 3)
      ctx.beginPath();
      ctx.arc(cx, icy - r * 0.3, r * 0.075, 0, TAU);
      ctx.fillStyle = "#f6ec4a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.026, icy - r * 0.3, r * 0.067, 0, TAU);
      ctx.fillStyle = "#081a52";
      ctx.fill();
      // pupil hitam bertepi cyan
      ctx.beginPath();
      ctx.arc(cx, icy, r * (0.1 + pr * 0.18), 0, TAU);
      ctx.fillStyle = "#020818";
      ctx.fill();
      ctx.strokeStyle = `rgba(94,231,255,${0.5 + 0.5 * glow})`;
      ctx.lineWidth = r * 0.02;
      ctx.stroke();
      // jarum bilah meruncing (jam, menit) + jarum detik tipis, berputar lalu berhenti di XII
      const blade = (an, len, w, col) => {
        const c = Math.cos(an);
        const s2 = Math.sin(an);
        const px = -s2;
        const py = c;
        ctx.beginPath();
        ctx.moveTo(cx - c * len * 0.08 + px * w * 0.5, icy - s2 * len * 0.08 + py * w * 0.5);
        ctx.lineTo(cx + c * len * 0.8 + px * w * 0.55, icy + s2 * len * 0.8 + py * w * 0.55);
        ctx.lineTo(cx + c * len, icy + s2 * len);
        ctx.lineTo(cx + c * len * 0.8 - px * w * 0.55, icy + s2 * len * 0.8 - py * w * 0.55);
        ctx.lineTo(cx - c * len * 0.08 - px * w * 0.5, icy - s2 * len * 0.08 - py * w * 0.5);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      };
      blade(-Math.PI / 2 + spin / 12, r * 0.36, r * 0.075, "#eafaff");
      blade(-Math.PI / 2 + spin, r * 0.56, r * 0.05, "#bff0ff");
      const sa = -Math.PI / 2 + spin * 3;
      ctx.strokeStyle = "#5ee7ff";
      ctx.lineWidth = r * 0.012;
      ctx.beginPath();
      ctx.moveTo(cx, icy);
      ctx.lineTo(cx + Math.cos(sa) * r * 0.6, icy + Math.sin(sa) * r * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, icy, r * 0.05, 0, TAU);
      ctx.fillStyle = "#eafaff";
      ctx.fill();
      // bayangan kelopak di bagian atas iris
      const tg = ctx.createLinearGradient(0, icy - r, 0, icy + r * 0.1);
      tg.addColorStop(0, "rgba(2,8,32,0.8)");
      tg.addColorStop(1, "rgba(2,8,32,0)");
      ctx.fillStyle = tg;
      ctx.fillRect(cx - r, icy - r, r * 2, r * 1.1);
      ctx.restore();
      // cincin limbal gelap
      ctx.strokeStyle = "#020c2e";
      ctx.lineWidth = r * 0.05;
      ctx.beginPath();
      ctx.arc(cx, icy, r, 0, TAU);
      ctx.stroke();
      // kilau: besar kanan-atas, kecil kiri-bawah, dan garis lensa horizontal (makin terang saat jam berhenti)
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.5, icy - r * 0.48, r * 0.17, r * 0.1, -0.6, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.5, icy + r * 0.42, r * 0.06, r * 0.04, -0.6, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      const lx = ctx.createLinearGradient(cx - r * 1.6, 0, cx + r * 1.6, 0);
      lx.addColorStop(0, "rgba(160,240,255,0)");
      lx.addColorStop(0.5, `rgba(235,252,255,${0.35 + 0.6 * glow})`);
      lx.addColorStop(1, "rgba(160,240,255,0)");
      ctx.fillStyle = lx;
      ctx.fillRect(cx - r * 1.6, icy - r * 0.2 - r * 0.012, r * 3.2, r * 0.024);
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();

      // ---- kelopak: pendar cyan lebar, garis bulu mata navy tebal, garis sorot putih tipis ----
      ctx.save();
      ctx.lineCap = "round";
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(94,231,255,0.28)";
      ctx.lineWidth = 22 * U;
      ctx.beginPath();
      top();
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#06143f";
      ctx.lineWidth = 9 * U;
      ctx.beginPath();
      top();
      ctx.stroke();
      ctx.strokeStyle = "#e9fbff";
      ctx.lineWidth = 2.2 * U;
      ctx.beginPath();
      ctx.moveTo(cx - ew / 2, cy - 4 * U);
      ctx.quadraticCurveTo(cx - ew * 0.05, cy - eh * 2 * op - 4 * U, cx + ew / 2, cy - eh * 0.1 * op - 4 * U);
      ctx.stroke();
      // kelopak bawah tipis
      ctx.strokeStyle = "rgba(200,240,255,0.85)";
      ctx.lineWidth = 2 * U;
      ctx.beginPath();
      ctx.moveTo(cx - ew * 0.4, cy + eh * 0.12 * op);
      ctx.quadraticCurveTo(cx + ew * 0.05, cy + eh * 1.28 * op, cx + ew * 0.45, cy - eh * 0.04 * op);
      ctx.stroke();
      if (op > 0.3) {
        // bulu mata: kait meruncing di sudut luar (terisi, bukan garis)
        for (let i = 0; i < 3; i++) {
          const k = 0.8 + i * 0.07;
          const bx = lerp(lerp(cx - ew / 2, cx - ew * 0.05, k), lerp(cx - ew * 0.05, cx + ew / 2, k), k);
          const by = lerp(lerp(cy, cy - eh * 2 * op, k), lerp(cy - eh * 2 * op, cy - eh * 0.1 * op, k), k);
          const L = ew * (0.07 - i * 0.012);
          const w = (7 - i * 1.5) * U;
          ctx.fillStyle = "#06143f";
          ctx.beginPath();
          ctx.moveTo(bx - w, by + w * 0.4);
          ctx.quadraticCurveTo(bx + L * 0.35, by - L * 0.15 * op, bx + L, by - L * (0.55 + i * 0.12) * op);
          ctx.quadraticCurveTo(bx + L * 0.4, by + w * 0.2, bx + w, by + w * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(170,236,255,0.6)";
          ctx.lineWidth = 1 * U;
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.restore();
    }

    function sinking(t) {
      const D = depth(t);
      seaBg(D);
      rays(t, 1 - D);
      // denyut cahaya di dentuman kuat & saat kaca pecah di SFX
      let pulse = 1 - seg(t, T.shatter, T.shatter + 0.4);
      HITS.forEach((hh) => STRONG.has(hh) && (pulse = Math.max(pulse, 0.6 * (1 - seg(t, hh, hh + 0.3)))));
      if (pulse > 0 && t > T.shatter - 0.01) {
        ctx.fillStyle = `rgba(120,220,255,${0.12 * pulse * (1 - D * 0.5)})`;
        ctx.fillRect(0, 0, W, H);
      }
      snowDraw(t, D);
      const head = diver(t, D);
      surface(t);
      plumeDraw(t);
      breath(t, head);
      const fa = easeOut(seg(t, T.collage, T.collage + 0.4));
      const [bx, by] = flyPos(t);
      if (t >= T.land) {
        // cahaya kupu-kupu menerangi kegelapan sebelum mata terbuka
        const lg = ctx.createRadialGradient(bx, by, 0, bx, by, M() * 0.5);
        lg.addColorStop(0, "rgba(94,231,255,0.18)");
        lg.addColorStop(1, "rgba(94,231,255,0)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, W, H);
      }
      eye(t);
      blueFire(t, easeOut(seg(t, T.snap, T.snap + 0.25)) * (1 + 0.6 * seg(t, T.zoom - 0.2, T.flash)));
      butterfly(bx, by, M() * 0.022, t, fa * (1 - seg(t, T.zoom - 0.15, T.zoom)), Math.sin(t * 1.7) * 0.25);
      const v = ctx.createRadialGradient(W / 2, H / 2, M() * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, `rgba(0,3,12,${0.35 + 0.4 * D})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(0,3,12,${1 - seg(t, 0, 0.35)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(240,252,255,${easeIn(seg(t, T.zoom - 0.1, T.flash))})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Kupu-kupu biru P3R (desain sendiri): sayap tembus cahaya bergradasi putih -> cyan -> biru tua di tepi,
    // urat sayap, bintik putih di ujung sayap depan, ekor di sayap belakang, kepakan 3D (sayap memipih),
    // pendar biru, dan jejak serbuk cahaya yang berjatuhan di belakangnya.
    function butterfly(x, y, s, t, a = 1, rot = 0) {
      if (a <= 0.01) return;
      const ph = t * 7.2;
      const open = 0.16 + 0.84 * (0.5 + 0.5 * Math.cos(ph)); // 1 = terbentang, 0.16 = hampir menutup
      const lift = Math.sin(ph) * s * 0.06;
      ctx.save();
      ctx.translate(x, y + lift);
      ctx.globalAlpha = a;
      // jejak serbuk cahaya (dalam koordinat layar, tidak ikut berputar)
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 28; i++) {
        const age = (t * 0.8 + i * 0.6180339) % 1;
        const px = -s * (0.6 + age * 6.5) * Math.cos(rot - 0.5) + Math.sin(i * 12.9 + t * 1.7) * s * 0.7 * age;
        const py = s * (0.4 + age * 3.2) + Math.sin(i * 4.3) * s * 0.5 * age;
        const sz = s * (0.05 + 0.09 * ((i * 7) % 3) / 2) * (1 - age);
        ctx.fillStyle = `rgba(150,230,255,${0.85 * (1 - age)})`;
        ctx.beginPath();
        ctx.arc(px, py, sz, 0, TAU);
        ctx.fill();
        if (i % 5 === 0 && age < 0.5) {
          ctx.strokeStyle = `rgba(230,250,255,${0.8 * (1 - age * 2)})`;
          ctx.lineWidth = s * 0.02;
          ctx.beginPath();
          ctx.moveTo(px - sz * 4, py);
          ctx.lineTo(px + sz * 4, py);
          ctx.moveTo(px, py - sz * 4);
          ctx.lineTo(px, py + sz * 4);
          ctx.stroke();
        }
      }
      ctx.rotate(rot);
      // pendar
      const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 4.5);
      gl.addColorStop(0, "rgba(90,190,255,0.5)");
      gl.addColorStop(0.4, "rgba(40,120,255,0.18)");
      gl.addColorStop(1, "rgba(40,120,255,0)");
      ctx.fillStyle = gl;
      ctx.fillRect(-s * 4.5, -s * 4.5, s * 9, s * 9);
      ctx.globalCompositeOperation = "source-over";
      const fore = () => {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.05);
        ctx.bezierCurveTo(s * 0.25, -s * 0.6, s * 0.85, -s * 1.3, s * 1.55, -s * 1.18);
        ctx.bezierCurveTo(s * 1.78, -s * 1.12, s * 1.7, -s * 0.72, s * 1.48, -s * 0.48);
        ctx.bezierCurveTo(s * 1.15, -s * 0.12, s * 0.55, s * 0.06, 0, s * 0.06);
        ctx.closePath();
      };
      const hind = () => {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.06);
        ctx.bezierCurveTo(s * 0.6, s * 0.02, s * 1.1, s * 0.32, s * 1.0, s * 0.78);
        ctx.bezierCurveTo(s * 0.95, s * 1.05, s * 0.62, s * 1.12, s * 0.42, s * 0.98);
        ctx.lineTo(s * 0.36, s * 1.42);
        ctx.lineTo(s * 0.24, s * 0.94);
        ctx.bezierCurveTo(s * 0.12, s * 0.66, s * 0.03, s * 0.34, 0, s * 0.14);
        ctx.closePath();
      };
      const veins = (pts, base) => {
        ctx.strokeStyle = "rgba(16,64,190,0.55)";
        ctx.lineWidth = s * 0.022;
        pts.forEach(([x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(base[0], base[1]);
          ctx.quadraticCurveTo((base[0] + x2) / 2, (base[1] + y2) / 2 - s * 0.08, x2, y2);
          ctx.stroke();
        });
      };
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side * open, 1);
        // sayap belakang dulu (lebih gelap), lalu sayap depan
        [hind, fore].forEach((shape, wi) => {
          const wg = ctx.createRadialGradient(s * 0.25, wi ? -s * 0.25 : s * 0.3, s * 0.05, s * 0.4, wi ? -s * 0.4 : s * 0.5, s * (wi ? 1.6 : 1.1));
          wg.addColorStop(0, "rgba(246,253,255,0.96)");
          wg.addColorStop(0.3, "rgba(140,226,255,0.9)");
          wg.addColorStop(0.7, wi ? "rgba(40,130,255,0.86)" : "rgba(30,100,240,0.86)");
          wg.addColorStop(1, "rgba(14,44,190,0.9)");
          ctx.shadowColor = "rgba(80,200,255,0.9)";
          ctx.shadowBlur = s * 0.7;
          shape();
          ctx.fillStyle = wg;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "rgba(8,30,130,0.95)";
          ctx.lineWidth = s * 0.05;
          ctx.stroke();
          ctx.strokeStyle = "rgba(190,240,255,0.55)";
          ctx.lineWidth = s * 0.018;
          ctx.stroke();
        });
        veins([[s * 1.5, -s * 1.1], [s * 1.6, -s * 0.8], [s * 1.35, -s * 0.45], [s * 0.95, -s * 0.12]], [s * 0.05, -s * 0.02]);
        veins([[s * 0.95, s * 0.7], [s * 0.65, s * 1.0], [s * 0.34, s * 1.3]], [s * 0.05, s * 0.1]);
        // bintik putih di ujung sayap depan
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        [[1.42, -1.0, 0.07], [1.56, -0.78, 0.05], [1.3, -1.08, 0.04]].forEach(([px, py, rr]) => {
          ctx.beginPath();
          ctx.arc(s * px, s * py, s * rr, 0, TAU);
          ctx.fill();
        });
        ctx.restore();
      });
      // tubuh, kepala, antena
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(235,252,255,0.95)";
      ctx.beginPath();
      ctx.ellipse(0, s * 0.18, s * 0.06, s * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.2, s * 0.08, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(200,245,255,0.9)";
      ctx.lineWidth = s * 0.025;
      [-1, 1].forEach((d) => {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.25);
        ctx.quadraticCurveTo(d * s * 0.12, -s * 0.6, d * s * 0.32, -s * 0.72);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(d * s * 0.32, -s * 0.72, s * 0.035, 0, TAU);
        ctx.fill();
      });
      ctx.restore();
    }
    // jalur kupu-kupu: turun menuntun siluet, lalu berhenti di depan mata
    function flyPos(t) {
      const ex = W / 2;
      const ey = H / 2 - Math.min(W * 0.8, H * 0.85) * 0.3;
      const k = easeIO(seg(t, T.white, T.land));
      const wx = W * 0.5 + Math.sin(t * 1.3) * W * 0.22 + Math.sin(t * 3.1) * W * 0.03;
      const wy = lerp(-H * 0.1, H * 0.36, easeOut(seg(t, T.collage, T.attack))) + Math.sin(t * 2.2) * H * 0.05;
      return [lerp(wx, ex + Math.sin(t * 2) * W * 0.02, k), lerp(wy, ey + Math.sin(t * 2.6) * H * 0.015, k)];
    }

    // api biru (Persona dipanggil selalu disertai api kebiruan)
    function blueFire(t, k, by = H) {
      if (k <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      [[14, 0.09, 1, "31,123,255"], [18, 0.06, 0.7, "94,231,255"], [22, 0.035, 0.45, "220,250,255"]].forEach(([n, ww, hk, rgb], L) => {
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * W + Math.sin(i * 7.3 + L) * W * 0.02;
          const hgt = H * (0.1 + 0.2 * Math.abs(Math.sin(i * 2.7 + L * 1.3))) * hk * k * (0.7 + 0.3 * Math.sin(t * (9 + L * 2) + i * 1.9));
          const w = W * ww;
          const sway = Math.sin(t * 6 + i + L) * w * 0.5;
          const g = ctx.createLinearGradient(0, by, 0, by - hgt);
          g.addColorStop(0, `rgba(${rgb},0.5)`);
          g.addColorStop(1, `rgba(${rgb},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x - w, by);
          ctx.quadraticCurveTo(x - w * 0.9, by - hgt * 0.55, x + sway, by - hgt);
          ctx.quadraticCurveTo(x + w * 0.9, by - hgt * 0.55, x + w, by);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    // kartu tarot "0 THE FOOL" yang pecah jadi kepingan kaca saat potret muncul
    let cardCv = null;
    function cardCanvas() {
      if (cardCv) return cardCv;
      const ch = Math.round(M() * 0.62);
      const cw = Math.round(ch * 0.58);
      const c = document.createElement("canvas");
      c.width = cw;
      c.height = ch;
      const x = c.getContext("2d");
      const g = x.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "#1f7bff");
      g.addColorStop(1, "#031c86");
      x.fillStyle = g;
      x.fillRect(0, 0, cw, ch);
      x.strokeStyle = "#f2fbff";
      x.lineWidth = ch * 0.012;
      x.strokeRect(ch * 0.03, ch * 0.03, cw - ch * 0.06, ch - ch * 0.06);
      x.lineWidth = ch * 0.004;
      x.strokeRect(ch * 0.05, ch * 0.05, cw - ch * 0.1, ch - ch * 0.1);
      x.fillStyle = "#f2fbff";
      x.textAlign = "center";
      x.font = `900 ${ch * 0.11}px "Times New Roman", serif`;
      x.fillText("0", cw / 2, ch * 0.2);
      x.beginPath();
      x.arc(cw / 2, ch * 0.5, cw * 0.26, 0, TAU);
      x.fill();
      x.fillStyle = "#1f7bff";
      x.beginPath();
      x.arc(cw / 2 + cw * 0.1, ch * 0.5 - cw * 0.05, cw * 0.23, 0, TAU);
      x.fill();
      x.fillStyle = "#f2fbff";
      x.font = `900 ${ch * 0.06}px "Times New Roman", serif`;
      x.fillText("THE FOOL", cw / 2, ch * 0.88);
      cardCv = c;
      return c;
    }
    function cardShatter(t) {
      const t0 = T.flash;
      if (t < t0 || t > T.art + 0.75) return;
      const c = cardCanvas();
      const ax = W / 2 - c.width / 2;
      const ay = H / 2 - c.height / 2;
      const pop = easeOut(seg(t, t0, t0 + 0.06));
      const k = seg(t, T.art + 0.05, T.art + 0.6);
      const e = 1 - Math.pow(1 - k, 4);
      if (k <= 0) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(lerp(1.25, 1, pop), lerp(1.25, 1, pop));
        ctx.shadowColor = "#5ee7ff";
        ctx.shadowBlur = 40 * U;
        ctx.drawImage(c, -c.width / 2, -c.height / 2);
        ctx.restore();
        return;
      }
      G.cells.forEach((cell) => {
        if (cell.cx < ax - W * 0.05 || cell.cx > ax + c.width + W * 0.05 || cell.cy < ay - H * 0.05 || cell.cy > ay + c.height + H * 0.05) return;
        const dx = cell.cx - W / 2;
        const dy = cell.cy - H / 2;
        ctx.save();
        ctx.globalAlpha = 1 - seg(k, 0.45, 1);
        ctx.translate(cell.cx + dx * e * 3.4, cell.cy + dy * e * 3.4 + e * e * H * 0.2 * cell.tone);
        ctx.rotate(cell.spin * e * 3.5);
        ctx.translate(-cell.cx, -cell.cy);
        path(cell.poly);
        ctx.save();
        ctx.clip();
        ctx.drawImage(c, ax, ay);
        ctx.restore();
        ctx.save();
        path(cell.poly);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(ax, ay, c.width, c.height);
        ctx.restore();
        ctx.restore();
      });
    }

    // akhir: bawah air yang terang, karakter melayang, nama gaya slab beranda
    // dentuman saat kartu pecah (2:10): guncangan, hentakan zoom, gelombang kejut, garis kecepatan
    const IMPACT = () => T.art + 0.05;
    function impactShake(t) {
      const q = seg(t, IMPACT(), IMPACT() + 0.75);
      if (q <= 0 || q >= 1) return [0, 0, 1];
      const amp = Math.pow(1 - q, 2) * U * 34;
      return [Math.sin(t * 173) * amp, Math.cos(t * 151) * amp, 1 + 0.14 * Math.pow(1 - easeOut(seg(t, IMPACT(), IMPACT() + 0.4)), 1)];
    }
    function impactFx(t, soft = false) {
      const t0 = IMPACT();
      const q = seg(t, t0, t0 + 0.6);
      if (q <= 0 || q >= 1) return;
      const D2 = Math.hypot(W, H);
      (soft ? [] : [0, 0.08, 0.18]).forEach((d, i) => {
        const k = seg(t, t0 + d, t0 + d + 0.6);
        if (k <= 0 || k >= 1) return;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, easeOut(k) * D2 * (0.6 + i * 0.1), 0, TAU);
        ctx.strokeStyle = i === 1 ? `rgba(94,231,255,${0.85 * (1 - k)})` : `rgba(255,255,255,${1 - k})`;
        ctx.lineWidth = [26, 14, 8][i] * U * (1 - k);
        ctx.stroke();
      });
      const l = seg(t, t0, t0 + 0.35);
      if (l < 1) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(220,250,255,${0.7 * (1 - l)})`;
        for (let i = 0; i < 64; i++) {
          const an = (i / 64) * TAU + (i % 3) * 0.05;
          const r0 = M() * (0.15 + 0.5 * easeOut(l)) * (0.8 + (i % 4) * 0.12);
          ctx.lineWidth = (i % 2 ? 2 : 4) * U;
          ctx.beginPath();
          ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0);
          ctx.lineTo(W / 2 + Math.cos(an) * (r0 + D2 * 0.35), H / 2 + Math.sin(an) * (r0 + D2 * 0.35));
          ctx.stroke();
        }
        ctx.restore();
      }
      // soft (opening abyss): kilat singkat saja supaya kaca yang pecah langsung terlihat
      ctx.fillStyle = soft
        ? `rgba(235,250,255,${0.55 * Math.pow(1 - seg(t, t0, t0 + 0.12), 2)})`
        : `rgba(255,255,255,${t < t0 + 0.05 ? 1 : 0.95 * Math.pow(1 - seg(t, t0 + 0.05, t0 + 0.3), 2)})`;
      ctx.fillRect(0, 0, W, H);
    }

    function sinkFinale(t) {
      const [shx, shy, pz] = impactShake(t);
      ctx.save();
      ctx.translate(W / 2 + shx, H / 2 + shy);
      ctx.scale(pz, pz);
      ctx.translate(-W / 2, -H / 2);
      sinkFinaleBody(t);
      ctx.restore();
      cardShatter(t);
      impactFx(t);
    }
    function sinkFinaleBody(t) {
      seaBg(0.12);
      rays(t, 1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let j = 0; j < 5; j++) {
        ctx.strokeStyle = `rgba(210,245,255,${0.16 - j * 0.03})`;
        ctx.lineWidth = 2 * U;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = (i / 40) * W;
          const y = H * (0.03 + j * 0.04) + Math.sin((i / 40) * 9 + t * 2.2 + j) * H * 0.01;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      snowDraw(t, 0.3);
      const k = easeOut(seg(t, T.flash, T.flash + 0.8));
      if (blueCut) {
        const narrow = W < 700;
        const h = H * (narrow ? 0.72 : 1.02);
        const fx = W * (narrow ? 0.56 : 0.68);
        const fy = H - h / 2 + (1 - k) * H * 0.1 + Math.sin(t * 1.3) * H * 0.008;
        const fr = -0.05 + Math.sin(t * 0.9) * 0.01;
        sGlow(blueGlow, blueCut, fx, fy, h, fr, k);
        if (rf) {
          const S = h / rf.fill;
          rf.render(t, { img: frameAt(blueFrames, t, 8, blueCut), rz: fr, tilt: 0.55, light: 1, rim: 0.5 });
          ctx.save();
          ctx.globalAlpha = k;
          ctx.drawImage(rf.canvas, fx - S / 2, fy - S / 2, S, S);
          ctx.restore();
        } else sImg(frameAt(blueFrames, t, 8, blueCut), fx, fy, h, fr, k);
      }
      for (let i = 0; i < 14; i++) {
        const age = (t * 0.25 + i / 14) % 1;
        bubble(W * ((i * 0.137) % 1), H * (1.05 - age * 1.2), (3 + (i % 4) * 2.5) * U, 0.8);
      }
      const fs = clamp(Math.min(W * 0.075, H * 0.1), 30, 92);
      const x0 = W * 0.05;
      const y0 = W < 700 ? H * 0.12 : H * 0.34;
      const p0 = T.plate - 0.15;
      ctx.save();
      ctx.globalAlpha = easeOut(seg(t, p0, p0 + 0.3));
      ctx.font = `700 ${fs * 0.24}px "Courier New", monospace`;
      ctx.fillStyle = "#bff3ff";
      ctx.fillText("PORTOFOLIO  //  2026", x0, y0 - fs * 0.3);
      ctx.restore();
      let y = y0;
      [["VASSELL", "#f2fbff"], ["ENHA", "#5ee7ff"], ["ATTHAYYA", "#f2fbff"]].forEach(([txt, bg], i) => {
        const p = easeOut(seg(t, p0 + 0.05 + i * 0.09, p0 + 0.35 + i * 0.09));
        y += slab(txt, x0 + (i === 1 ? fs * 0.45 : 0), y, fs, bg, "#061a44", p) + fs * 0.1;
      });
      const r = easeOut(seg(t, p0 + 0.4, p0 + 0.7));
      if (r > 0) {
        ctx.save();
        ctx.globalAlpha = r;
        ctx.fillStyle = "#5ee7ff";
        ctx.fillRect(x0, y + fs * 0.15, fs * 3.2 * r, 3 * U);
        ctx.font = `700 ${fs * 0.26}px "Courier New", monospace`;
        ctx.fillStyle = "#f2fbff";
        ctx.fillText("FULL STACK DEVELOPER", x0, y + fs * 0.6);
        ctx.restore();
      }
      blueFire(t, 0.35 * (1 - seg(t, T.art, T.out)), H * 1.02);
      const ft = seg(t, T.plate, T.out);
      butterfly(lerp(W * 0.55, W * 0.92, easeIO(ft)) + Math.sin(t * 2) * W * 0.02, lerp(H * 0.7, -H * 0.05, easeIn(ft)), M() * 0.02, t, easeOut(seg(t, T.art + 0.4, T.art + 0.7)), 0.3);
      ctx.fillStyle = `rgba(240,252,255,${0.85 * (1 - seg(t, T.flash, T.art + 0.25))})`;
      ctx.fillRect(0, 0, W, H);
    }

    /* ===== Abyss: video tenggelam diputar konstan AB.rate (tanpa ubah kecepatan / loncat), kamera satu tarikan kontinu ===== */
    // Cipratan di video (detik 1.0) jatuh tepat di AB.splash; sesudahnya video jalan pelan konstan (slow-mo).
    const MOUTH = [0.19, 0.47]; // posisi mulut karakter di video (proporsi), sumber gelembung
    const vAt = (t) => Math.max(0, 1 + (t - AB.splash) * AB.rate);
    let heroCv = null;
    function syncVid(t) {
      if (!vid || !vidOk || vid.readyState < 2) return false;
      const vt = vAt(t);
      try {
        if (window.__introDebug && typeof window.__introT === "number") {
          if (!vid.paused) vid.pause();
          if (Math.abs(vid.currentTime - vt) > 0.02) vid.currentTime = vt;
        } else {
          if (Math.abs(vid.playbackRate - AB.rate) > 0.001) vid.playbackRate = AB.rate;
          // koreksi hanya bila benar-benar melenceng (mis. tab sempat tertahan); selebihnya video jalan sendiri
          if (Math.abs(vid.currentTime - vt) > 0.35) vid.currentTime = vt;
          if (vid.paused && vt < vid.duration - 0.05) vid.play().catch(() => {});
        }
      } catch {}
      // simpan satu frame terang (karakter terbalik di air) untuk layar akhir
      if (!heroCv && !vid.seeking && vid.currentTime >= 1.9 && vid.currentTime < 3.4 && Math.abs(vid.currentTime - vt) < 0.2) {
        try {
          const c = document.createElement("canvas");
          c.width = vid.videoWidth;
          c.height = vid.videoHeight;
          c.getContext("2d").drawImage(vid, 0, 0);
          heroCv = c;
        } catch {}
      }
      return true;
    }
    // gambar sumber memenuhi layar; di layar sempit, titik fokus (karakter di kiri) tetap terlihat
    let lastCover = null;
    function cover(src, sw, sh, fx, z = 1, dy = 0, rot = 0) {
      const s = Math.max(W / sw, H / sh) * z;
      const dw = sw * s;
      const dh = sh * s;
      const x = clamp(W * 0.38 - fx * dw, W - dw, 0);
      const y = (H - dh) / 2 + dy;
      if (rot) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(rot);
        ctx.translate(-W / 2, -H / 2);
      }
      ctx.drawImage(src, x, y, dw, dh);
      if (rot) ctx.restore();
      lastCover = { x, y, dw, dh };
    }
    const vpos = (px, py) => (lastCover ? [lastCover.x + px * lastCover.dw, lastCover.y + py * lastCover.dh] : [W * px, H * py]);

    function causticLines(t, a) {
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let j = 0; j < 6; j++) {
        ctx.strokeStyle = `rgba(210,245,255,${(0.16 - j * 0.022) * a})`;
        ctx.lineWidth = (2.4 - j * 0.25) * U;
        ctx.beginPath();
        for (let i = 0; i <= 44; i++) {
          const x = (i / 44) * W;
          const y = H * (0.02 + j * 0.035) + Math.sin((i / 44) * (8 + j) + t * (2 + j * 0.3) + j) * H * 0.012;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // kamera: momentum setelah nyebur (meluncur cepat lalu melambat) + dorong maju & turun yang kontinu
    function camAbyss(t) {
      const s = Math.max(0, t - AB.splash);
      const glide = 1 - Math.exp(-s * 1.6); // 0 -> 1, cepat di awal, makin pelan
      const slow = easeIO(seg(t, AB.splash, AB.impact));
      let kick = 0;
      HITS.forEach((h) => h < AB.eyeIn && (kick = Math.max(kick, (STRONG.has(h) ? 0.016 : 0.008) * (1 - seg(t, h, h + 0.16)))));
      const splashPunch = 0.04 * Math.exp(-s * 1.6) * (t >= AB.splash ? 1 : 0);
      // zoom dijaga kecil supaya video tetap tajam
      return {
        z: 1 + 0.025 * glide + 0.06 * slow + kick + splashPunch,
        dy: -H * (0.02 * glide + 0.03 * slow) + Math.sin(t * 0.9) * H * 0.004,
        rot: -0.02 * slow + Math.sin(t * 0.5) * 0.003,
      };
    }

    // lengkung mata: terbuka di 3 kick, mendekat, lalu ditarik mundur di jeda hening (antisipasi)
    function eyeAbyss(t) {
      const step = (a, from, to, d = 0.14) => from + (to - from) * easeOut(seg(t, a, a + d));
      let op = 0.015 * seg(t, AB.eyeIn, AB.o1); // garis tipis bercahaya sebelum terbuka
      if (t >= AB.o1) op = step(AB.o1, 0.015, 0.2);
      if (t >= AB.o2) op = step(AB.o2, 0.2, 0.58);
      if (t >= AB.o3) op = step(AB.o3, 0.58, 1, 0.12);
      // mendekat pelan sesudah terbuka penuh, lalu ditarik mundur saat jeda (tarikan napas sebelum dentuman)
      const inZ = 1 + 0.55 * easeIO(seg(t, AB.o3, AB.gap));
      const back = 0.2 * easeOut(seg(t, AB.gap, AB.gap + 0.12));
      const z = inZ - back;
      // pupil mengecil saat kaget, lalu melebar penuh menjelang dentuman
      const pupil = t < AB.o3 ? 0.3 : t < AB.gap ? lerp(0.3, 0.2, easeOut(seg(t, AB.o3, AB.o3 + 0.15))) : lerp(0.2, 0.5, easeIn(seg(t, AB.gap, AB.impact)));
      // jarum berputar makin cepat, lalu berhenti tegak di XII dengan sedikit pantulan
      const spin = t < AB.snap ? Math.pow(AB.snap - t, 1.6) * 14 + (AB.snap - t) * 6 : Math.sin(seg(t, AB.snap, AB.snap + 0.12) * Math.PI) * 0.12 * (1 - seg(t, AB.snap, AB.snap + 0.12));
      const glow = seg(t, AB.gap, AB.impact);
      return { op, z, pupil, spin, glow };
    }


    /* ===== Pita cut-in ala P3R: saat summon, mata karakter tampil di pita horizontal, muncul "!!", lalu
       pita itu pecah seketika jadi keping besar yang terbang ke kamera (ref: cut-in summon Persona di P3R). ===== */
    const BAND_TILT = -0.035;
    const bandFull = () => Math.min(H * 0.62, Math.min(W * 0.8, H * 0.85) * 0.8, W * 0.52);
    // pita membuka bertahap di tiap kick, sejalan dengan kelopak mata
    function bandOpen(t) {
      const step = (a, from, to, d = 0.1) => from + (to - from) * easeOut(seg(t, a, a + d));
      let o = 0.035 * easeOut(seg(t, AB.eyeIn, AB.eyeIn + 0.3));
      if (t >= AB.o1) o = step(AB.o1, 0.035, 0.5);
      if (t >= AB.o2) o = step(AB.o2, 0.5, 0.82);
      if (t >= AB.o3) o = step(AB.o3, 0.82, 1);
      return o;
    }
    function bandGeom(t) {
      const full = bandFull();
      const o = bandOpen(t);
      // pita "memukul" maju di kick, menarik napas di jeda hening
      let punch = 0;
      [[AB.crack2, 0.035], [AB.drop, 0.06], [AB.only, 0.03]].forEach(([h, a]) => (punch = t >= h ? Math.max(punch, a * (1 - easeOut(seg(t, h, h + 0.2)))) : punch));
      const breath = 0.025 * easeOut(seg(t, AB.gap, AB.gap + 0.12)) * (1 - seg(t, AB.drop, AB.drop + 0.05));
      return {
        cx: W / 2,
        cy: H / 2,
        hw: Math.hypot(W, H) * 0.62 * easeOut(seg(t, AB.eyeIn, AB.eyeIn + 0.35)),
        h: Math.max(2 * U, full * o),
        bow: full * o * 0.22,
        rot: BAND_TILT,
        s: 1 + punch - breath,
      };
    }
    function bandXf(b) {
      ctx.translate(b.cx, b.cy);
      ctx.rotate(b.rot);
      ctx.scale(b.s, b.s);
    }
    function bandUnXf(b) {
      ctx.scale(1 / b.s, 1 / b.s);
      ctx.rotate(-b.rot);
      ctx.translate(-b.cx, -b.cy);
    }
    // pita sedikit melebar di kedua ujung (kesan lengkung kamera seperti cut-in P3R)
    function bandPath(b) {
      const { hw, h, bow } = b;
      ctx.beginPath();
      ctx.moveTo(-hw, -h / 2 - bow);
      ctx.quadraticCurveTo(0, -h / 2 + bow, hw, -h / 2 - bow);
      ctx.lineTo(hw, h / 2 + bow);
      ctx.quadraticCurveTo(0, h / 2 - bow, -hw, h / 2 + bow);
      ctx.closePath();
    }
    function inBand(b, x, y) {
      const dx = x - b.cx;
      const dy = y - b.cy;
      const c = Math.cos(-b.rot);
      const sn = Math.sin(-b.rot);
      const lx = (dx * c - dy * sn) / b.s;
      const ly = (dx * sn + dy * c) / b.s;
      return Math.abs(lx) <= b.hw && Math.abs(ly) <= b.h / 2 + b.bow * (lx / b.hw) ** 2;
    }

    /* ===== Kartu Arcana: di P3, saat Persona dipanggil sebuah kartu tarot muncul lalu pecah. Di sini kartu
       "0 · THE FOOL" (arcana protagonis P3, lambang awal perjalanan) masuk berputar di kick ketiga dan ikut
       pecah bersama pita di "time will tell". Desain kartunya original (bukan salinan kartu Atlus). ===== */
    let cardCache = null;
    function roundRect(x, c, y, w, h, r) {
      x.beginPath();
      x.roundRect(c, y, w, h, r);
    }
    function buildCards(cw, ch) {
      const k = dpr;
      const mk = () => {
        const c = document.createElement("canvas");
        c.width = Math.ceil(cw * k);
        c.height = Math.ceil(ch * k);
        const x = c.getContext("2d");
        x.scale(k, k);
        return [c, x];
      };
      const r = cw * 0.05;
      const bw = cw * 0.075; // tebal bingkai
      const ix = bw;
      const iy = bw;
      const iw = cw - bw * 2;
      const ih = ch - bw * 2;
      // bingkai biru bertekstur seperti kartu tarot P3
      const frame = (x, seed) => {
        let g = x.createLinearGradient(0, 0, cw, ch);
        g.addColorStop(0, "#5f8fcf");
        g.addColorStop(0.5, "#2c5a9e");
        g.addColorStop(1, "#4a7cc0");
        x.fillStyle = g;
        roundRect(x, 0, 0, cw, ch, r);
        x.fill();
        const rs = rng(seed);
        x.save();
        roundRect(x, 0, 0, cw, ch, r);
        x.clip();
        for (let i = 0; i < 260; i++) {
          x.strokeStyle = rs() < 0.5 ? `rgba(200,230,255,${0.08 + rs() * 0.18})` : `rgba(10,30,80,${0.1 + rs() * 0.2})`;
          x.lineWidth = cw * (0.003 + rs() * 0.006);
          const px = rs() * cw;
          const py = rs() * ch;
          const a = rs() * TAU;
          const l = cw * (0.02 + rs() * 0.05);
          x.beginPath();
          x.moveTo(px, py);
          x.quadraticCurveTo(px + Math.cos(a + 1) * l * 0.6, py + Math.sin(a + 1) * l * 0.6, px + Math.cos(a) * l, py + Math.sin(a) * l);
          x.stroke();
        }
        x.restore();
        x.strokeStyle = "#0b2350";
        x.lineWidth = cw * 0.012;
        roundRect(x, 0, 0, cw, ch, r);
        x.stroke();
      };
      const panelEdge = (x) => {
        x.strokeStyle = "#eaf6ff";
        x.lineWidth = cw * 0.012;
        x.strokeRect(ix, iy, iw, ih);
        x.strokeStyle = "#0b2350";
        x.lineWidth = cw * 0.006;
        x.strokeRect(ix - cw * 0.012, iy - cw * 0.012, iw + cw * 0.024, ih + cw * 0.024);
      };
      // latar belah ketupat dengan kilau mutiara
      const checker = (x, light, dark) => {
        x.save();
        x.beginPath();
        x.rect(ix, iy, iw, ih);
        x.clip();
        x.fillStyle = dark;
        x.fillRect(ix, iy, iw, ih);
        const d = iw * 0.2;
        x.fillStyle = light;
        for (let row = -1; row < ih / d + 2; row++) {
          for (let col = -1; col < iw / d + 2; col++) {
            const cx = ix + col * d;
            const cy = iy + row * d;
            x.beginPath();
            x.moveTo(cx, cy - d / 2);
            x.lineTo(cx + d / 2, cy);
            x.lineTo(cx, cy + d / 2);
            x.lineTo(cx - d / 2, cy);
            x.closePath();
            x.fill();
          }
        }
        let g = x.createRadialGradient(ix + iw * 0.35, iy + ih * 0.3, 0, ix + iw * 0.35, iy + ih * 0.3, ih * 0.9);
        g.addColorStop(0, "rgba(255,255,255,0.22)");
        g.addColorStop(0.5, "rgba(170,220,255,0.08)");
        g.addColorStop(1, "rgba(20,40,90,0.3)");
        x.fillStyle = g;
        x.fillRect(ix, iy, iw, ih);
        x.restore();
      };
      // --- sisi depan ---
      const [front, f] = mk();
      frame(f, 515);
      checker(f, "#e6eef6", "#6c84a3");
      // siluet hitam: karakter Vassell (rambut ikal berantakan, jas, dua jari di pelipis) + kupu-kupu
      f.save();
      f.beginPath();
      f.rect(ix, iy, iw, ih);
      f.clip();
      const X = (v) => ix + v * iw;
      const Y = (v) => iy + v * iw;
      f.fillStyle = "#04060c";
      // badan & bahu (jas)
      f.beginPath();
      f.moveTo(X(-0.02), Y(1.7));
      f.lineTo(X(-0.01), Y(1.0));
      f.quadraticCurveTo(X(0.04), Y(0.84), X(0.24), Y(0.81));
      f.lineTo(X(0.42), Y(0.77));
      f.lineTo(X(0.5), Y(0.8));
      f.lineTo(X(0.58), Y(0.77));
      f.lineTo(X(0.76), Y(0.81));
      f.quadraticCurveTo(X(0.96), Y(0.84), X(1.01), Y(1.0));
      f.lineTo(X(1.02), Y(1.7));
      f.closePath();
      f.fill();
      // leher
      f.beginPath();
      f.moveTo(X(0.44), Y(0.62));
      f.lineTo(X(0.56), Y(0.62));
      f.lineTo(X(0.58), Y(0.79));
      f.lineTo(X(0.42), Y(0.79));
      f.closePath();
      f.fill();
      // kepala
      f.beginPath();
      f.ellipse(X(0.5), Y(0.5), iw * 0.155, iw * 0.185, -0.08, 0, TAU);
      f.fill();
      // rambut ikal berantakan: gumpalan + jumput runcing
      const rh = rng(77);
      for (let i = 0; i < 18; i++) {
        const a = Math.PI * (0.98 + (i / 17) * 1.06) + (rh() - 0.5) * 0.12;
        const rr = iw * (0.14 + rh() * 0.03);
        f.beginPath();
        f.arc(X(0.5) + Math.cos(a) * rr, Y(0.46) + Math.sin(a) * rr, iw * (0.032 + rh() * 0.026), 0, TAU);
        f.fill();
      }
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.0 + (i / 8) * 1.0) + (rh() - 0.5) * 0.2;
        const r0 = iw * 0.16;
        const r1 = iw * (0.21 + rh() * 0.05);
        const w = 0.16;
        f.beginPath();
        f.moveTo(X(0.5) + Math.cos(a - w) * r0, Y(0.46) + Math.sin(a - w) * r0);
        f.quadraticCurveTo(X(0.5) + Math.cos(a + 0.25) * r1 * 0.95, Y(0.46) + Math.sin(a + 0.25) * r1 * 0.95, X(0.5) + Math.cos(a + 0.3) * r1, Y(0.46) + Math.sin(a + 0.3) * r1);
        f.lineTo(X(0.5) + Math.cos(a + w) * r0, Y(0.46) + Math.sin(a + w) * r0);
        f.fill();
      }
      // poni jatuh di dahi
      [[0.4, 0.4, 0.36, 0.55], [0.5, 0.39, 0.46, 0.56], [0.6, 0.4, 0.6, 0.53]].forEach(([x0, y0, x1, y1]) => {
        f.beginPath();
        f.moveTo(X(x0 - 0.05), Y(y0));
        f.quadraticCurveTo(X(x1 + 0.04), Y((y0 + y1) / 2), X(x1), Y(y1));
        f.lineTo(X(x0 + 0.05), Y(y0));
        f.fill();
      });
      // lengan terangkat, dua jari menyentuh pelipis
      f.beginPath();
      f.moveTo(X(0.08), Y(1.0));
      f.lineTo(X(-0.06), Y(0.74));
      f.quadraticCurveTo(X(0.0), Y(0.56), X(0.2), Y(0.5));
      f.lineTo(X(0.3), Y(0.46));
      f.lineTo(X(0.37), Y(0.45));
      f.lineTo(X(0.37), Y(0.49));
      f.lineTo(X(0.31), Y(0.51));
      f.lineTo(X(0.29), Y(0.57));
      f.quadraticCurveTo(X(0.14), Y(0.62), X(0.11), Y(0.74));
      f.lineTo(X(0.22), Y(0.93));
      f.closePath();
      f.fill();
      // mata putih (khas siluet kartu P3)
      f.fillStyle = "#eaf8ff";
      f.beginPath();
      f.ellipse(X(0.57), Y(0.51), iw * 0.032, iw * 0.011, -0.12, 0, TAU);
      f.fill();
      // kerah & lapel jas (garis putih tipis)
      f.strokeStyle = "rgba(234,248,255,0.85)";
      f.lineWidth = iw * 0.012;
      f.beginPath();
      f.moveTo(X(0.42), Y(0.8));
      f.lineTo(X(0.5), Y(0.97));
      f.lineTo(X(0.58), Y(0.8));
      f.stroke();
      f.strokeStyle = "rgba(234,248,255,0.4)";
      f.lineWidth = iw * 0.008;
      f.beginPath();
      f.moveTo(X(0.34), Y(0.83));
      f.lineTo(X(0.45), Y(1.08));
      f.moveTo(X(0.66), Y(0.83));
      f.lineTo(X(0.55), Y(1.08));
      f.stroke();
      // kupu-kupu kecil
      f.fillStyle = "#04060c";
      const bx = X(0.8);
      const by = Y(0.3);
      const bs = iw * 0.06;
      [-1, 1].forEach((d) => {
        f.beginPath();
        f.ellipse(bx + d * bs * 0.55, by - bs * 0.2, bs * 0.55, bs * 0.38, d * 0.5, 0, TAU);
        f.fill();
        f.beginPath();
        f.ellipse(bx + d * bs * 0.4, by + bs * 0.3, bs * 0.35, bs * 0.25, d * -0.4, 0, TAU);
        f.fill();
      });
      f.restore();
      // lengkung angka di bawah
      const ay = iy + ih - iw * 0.36;
      const arch = (x) => {
        x.beginPath();
        x.moveTo(ix, iy + ih);
        x.lineTo(ix, ay + iw * 0.12);
        x.ellipse(ix + iw / 2, ay + iw * 0.12, iw / 2, iw * 0.2, 0, Math.PI, 0);
        x.lineTo(ix + iw, iy + ih);
        x.closePath();
      };
      let g = f.createLinearGradient(0, ay - iw * 0.1, 0, iy + ih);
      g.addColorStop(0, "#5d8fd2");
      g.addColorStop(1, "#1f4a8c");
      f.fillStyle = g;
      arch(f);
      f.fill();
      f.strokeStyle = "#eaf6ff";
      f.lineWidth = cw * 0.012;
      arch(f);
      f.stroke();
      f.textAlign = "center";
      f.textBaseline = "middle";
      f.font = `900 ${iw * 0.26}px "Arial Black", Impact, sans-serif`;
      f.lineWidth = iw * 0.03;
      f.strokeStyle = "#0b2350";
      f.strokeText("0", ix + iw / 2, ay + iw * 0.16);
      f.fillStyle = "#ffffff";
      f.fillText("0", ix + iw / 2, ay + iw * 0.16);
      panelEdge(f);
      // --- sisi belakang ---
      const [back, b] = mk();
      frame(b, 616);
      checker(b, "#2a4f8f", "#16326a");
      b.save();
      b.translate(cw / 2, ch / 2);
      b.strokeStyle = "#cfe6ff";
      b.lineWidth = cw * 0.012;
      b.beginPath();
      b.arc(0, 0, cw * 0.22, 0, TAU);
      b.stroke();
      b.fillStyle = "#0b2350";
      b.beginPath();
      b.arc(0, 0, cw * 0.2, 0, TAU);
      b.fill();
      b.fillStyle = "#f6ec4a";
      b.beginPath();
      b.arc(0, 0, cw * 0.1, 0, TAU);
      b.fill();
      b.fillStyle = "#0b2350";
      b.beginPath();
      b.arc(cw * 0.04, -cw * 0.025, cw * 0.09, 0, TAU);
      b.fill();
      b.restore();
      panelEdge(b);
      return { front, back, cw, ch, dpr: k };
    }
    function arcana(t) {
      const full = bandFull();
      const ch = full * 0.9;
      const cw = ch * 0.62;
      if (!cardCache || Math.abs(cardCache.ch - ch) > 0.5 || cardCache.dpr !== dpr) cardCache = buildCards(cw, ch);
      const early = !cutin && t < AB.card; // cadangan bila gambar cut-in gagal dimuat: punggung kartu melayang
      const k = early ? 0 : seg(t, AB.card, AB.card + 0.5);
      // jatuh dari atas sambil berputar 2 putaran yang makin pelan, lalu mendarat menghadap depan
      // (saat-saat kartu menyamping sinkron dengan desis di SFX: +0.022, +0.072, +0.139, +0.25 detik)
      const back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
      const ang = early ? Math.PI + Math.sin(t * 1.1) * 0.5 : TAU * 2 * Math.pow(1 - k, 3) + Math.sin(t * 1.3) * 0.12 * easeOut(k);
      const sx = Math.cos(ang);
      const land = early ? 1 : back(seg(t, AB.card, AB.card + 0.45));
      let sc = early ? 0.8 : lerp(0.55, 1, land);
      sc *= 1 - 0.06 * easeOut(seg(t, AB.gap, AB.gap + 0.12)) * (1 - seg(t, AB.drop, AB.drop + 0.05));
      [[AB.only, 0.05]].forEach(([h, a]) => t >= h && (sc *= 1 + a * (1 - easeOut(seg(t, h, h + 0.22)))));
      const y = H / 2 + Math.sin(t * 1.7) * full * 0.015 - (early ? 0 : full * 0.55 * (1 - land));
      ctx.save();
      // pendar di belakang kartu
      const glow = 0.35 + 0.45 * seg(t, AB.only, AB.impact);
      const gr = ctx.createRadialGradient(W / 2, y, 0, W / 2, y, ch * 0.75);
      gr.addColorStop(0, `rgba(140,240,255,${glow * Math.min(1, k * 3 + (early ? 0.4 : 0))})`);
      gr.addColorStop(1, "rgba(94,231,255,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(W / 2 - ch, y - ch, ch * 2, ch * 2);
      const lr = early ? 1 : seg(t, AB.card + 0.38, AB.card + 0.72);
      if (lr > 0 && lr < 1) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(200,245,255,${0.8 * (1 - lr)})`;
        ctx.lineWidth = (6 * (1 - lr) + 1) * U;
        ctx.beginPath();
        ctx.ellipse(W / 2, y, cw * (0.6 + 0.9 * easeOut(lr)), ch * (0.55 + 0.6 * easeOut(lr)), 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      ctx.translate(W / 2, y);
      ctx.rotate(-0.04);
      ctx.scale(Math.max(0.03, Math.abs(sx)) * sc, sc);
      ctx.shadowColor = "rgba(2,8,40,0.6)";
      ctx.shadowBlur = 18 * U;
      ctx.drawImage(sx >= 0 ? cardCache.front : cardCache.back, -cw / 2, -ch / 2, cw, ch);
      ctx.shadowBlur = 0;
      // kilau saat kartu menyamping + sapuan cahaya di kick drop
      const side = Math.pow(1 - Math.abs(sx), 2) * 0.85;
      const sw = seg(t, AB.only, AB.only + 0.35);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, cw * 0.06);
      ctx.clip();
      if (side > 0.01) {
        ctx.fillStyle = `rgba(235,250,255,${side})`;
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      }
      if (sw > 0 && sw < 1) {
        const bx = lerp(-cw * 1.2, cw * 1.2, easeIO(sw));
        const lg = ctx.createLinearGradient(bx - cw * 0.4, 0, bx + cw * 0.4, 0);
        lg.addColorStop(0, "rgba(255,255,255,0)");
        lg.addColorStop(0.5, "rgba(255,255,255,0.7)");
        lg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = lg;
        ctx.rotate(0.35);
        ctx.fillRect(-cw * 1.5, -ch, cw * 3, ch * 2);
      }
      ctx.restore();
      ctx.restore();
    }

    function bandScene(t, eo, clean) {
      const b = bandGeom(t);
      if (b.hw < 1) return;
      const fade = easeOut(seg(t, AB.eyeIn, AB.eyeIn + 0.4));
      ctx.save();
      bandXf(b);
      bandPath(b);
      ctx.save();
      ctx.clip();
      ctx.globalAlpha = fade;
      // isi pita: biru dalam + gelembung cyan besar yang bergeser pelan
      const top = -b.h / 2 - b.bow;
      const bg = ctx.createLinearGradient(0, top, 0, -top);
      bg.addColorStop(0, "#0a3fb0");
      bg.addColorStop(0.5, "#1690ea");
      bg.addColorStop(1, "#0a3fb0");
      ctx.fillStyle = bg;
      ctx.fillRect(-b.hw, top, b.hw * 2, -top * 2);
      ctx.globalCompositeOperation = "lighter";
      const full = bandFull();
      for (let i = 0; i < 9; i++) {
        const span = b.hw * 2.4;
        const x = ((((i * 0.293 + 0.07) - t * 0.03) % 1) + 1) % 1 * span - span / 2;
        const y = (((i * 0.618) % 1) - 0.5) * full * 0.8;
        const rr = full * (0.18 + ((i * 0.37) % 1) * 0.32);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, "rgba(120,235,255,0)");
        g.addColorStop(0.7, "rgba(120,235,255,0.07)");
        g.addColorStop(0.93, "rgba(180,248,255,0.3)");
        g.addColorStop(1, "rgba(180,248,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      // berkas cahaya vertikal di air terang
      for (let i = 0; i < 12; i++) {
        const span = b.hw * 2.2;
        const x = ((((i * 0.417) - t * 0.05) % 1) + 1) % 1 * span - span / 2;
        const w = full * (0.03 + ((i * 0.53) % 1) * 0.09);
        const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
        g.addColorStop(0, "rgba(200,250,255,0)");
        g.addColorStop(0.5, `rgba(200,250,255,${0.1 + ((i * 0.37) % 1) * 0.14})`);
        g.addColorStop(1, "rgba(200,250,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - w, top, w * 2, -top * 2);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      // cut-in mata karakter: geser pelan, lalu di kick ketiga "ditembus" (membesar & lenyap) jadi kartu Arcana
      const swap = cutin ? seg(t, AB.card, AB.card + 0.12) : 1;
      if (cutin) {
        // sesudah kick ketiga mata tetap ada di belakang kartu: dihentak, lalu meredup & kebiruan
        const iw = cutin.naturalWidth;
        const ih = cutin.naturalHeight;
        const sc = Math.max((W * 1.06) / iw, (full * 1.1) / ih) * (1 + 0.07 * seg(t, AB.eyeIn, AB.card) + 0.18 * Math.sin(Math.PI * swap) + 0.04 * swap + 0.03 * seg(t, AB.o3, AB.impact));
        ctx.globalAlpha = fade * (1 - 0.6 * easeOut(swap));
        ctx.drawImage(cutin, -(iw * sc) / 2 + lerp(W * 0.012, -W * 0.02, seg(t, AB.eyeIn, AB.impact)), -(ih * sc) / 2, iw * sc, ih * sc);
        ctx.globalAlpha = 1;
        if (swap > 0) {
          ctx.fillStyle = `rgba(8,40,140,${0.4 * swap})`;
          ctx.fillRect(-b.hw, top, b.hw * 2, -top * 2);
        }
      }
      bandUnXf(b);
      // kartu Arcana di dalam pita (menggantikan mata jam)
      if (swap > 0 || !cutin) {
        ctx.save();
        ctx.globalAlpha = fade * (cutin ? easeOut(seg(t, AB.card, AB.card + 0.08)) : 1);
        arcana(t);
        ctx.restore();
      }
      bandXf(b);
      // bayangan tipis di tepi atas/bawah pita (kedalaman)
      const sh = ctx.createLinearGradient(0, top, 0, -top);
      sh.addColorStop(0, "rgba(2,8,34,0.55)");
      sh.addColorStop(0.16, "rgba(2,8,34,0)");
      sh.addColorStop(0.84, "rgba(2,8,34,0)");
      sh.addColorStop(1, "rgba(2,8,34,0.55)");
      ctx.fillStyle = sh;
      ctx.fillRect(-b.hw, top, b.hw * 2, -top * 2);
      // muatan cahaya: dari "Only" sampai dentuman, tengah pita makin putih
      const charge = 0.6 * easeIn(seg(t, AB.only, AB.impact));
      let pop = 0;
      if (!clean) {
        [AB.only, AB.only + 0.05, AB.card].forEach((h, i) => (pop = t >= h ? Math.max(pop, [0.3, 0.25, cutin ? 0.6 : 0.5][i] * (1 - seg(t, h, h + 0.14))) : pop));
      }
      if (charge + pop > 0.005) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.hw * 0.7);
        g.addColorStop(0, `rgba(230,252,255,${Math.min(1, charge + pop)})`);
        g.addColorStop(1, `rgba(94,231,255,${pop * 0.5})`);
        ctx.fillStyle = g;
        ctx.fillRect(-b.hw, top, b.hw * 2, -top * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
      // tepi pita: garis putih tegas + pendar cyan
      const edge = (y0, dir) => {
        ctx.beginPath();
        ctx.moveTo(-b.hw, y0 - dir * b.bow);
        ctx.quadraticCurveTo(0, y0 + dir * b.bow, b.hw, y0 - dir * b.bow);
      };
      ctx.globalAlpha = fade;
      [[-b.h / 2, 1], [b.h / 2, -1]].forEach(([y0, dir]) => {
        edge(y0, dir);
        ctx.strokeStyle = "rgba(94,231,255,0.35)";
        ctx.lineWidth = 7 * U;
        ctx.stroke();
        ctx.strokeStyle = "rgba(240,253,255,0.95)";
        ctx.lineWidth = 2.2 * U;
        ctx.stroke();
      });
      ctx.restore();
    }
    // "!!" khas cut-in P3R, diukur dari tangkapan layar cut-in P3R: dua bilah miring yang meruncing ke bawah
    // plus "titik" jajar genjang, isi gelap tembus pandang, garis tepi putih tipis, bayangan gelap bergeser ke
    // kanan-bawah, dan menyembul keluar dari tepi atas pita. Satuan = tinggi pita penuh, pusat = tengah pita.
    const BANG = [
      { bar: [[0.92, -0.763], [1.134, -0.858], [0.817, -0.034], [0.699, 0.014]], dot: [[0.653, 0.108], [0.807, 0.037], [0.746, 0.196], [0.618, 0.247]] },
      { bar: [[1.153, -0.581], [1.342, -0.659], [1.077, -0.148], [0.945, -0.105]], dot: [[0.884, 0.004], [1.023, -0.067], [0.969, 0.081], [0.835, 0.131]] },
    ];
    // out: 0..1 sesudah pita pecah, "!!" ikut terlempar ke kanan-atas dan lenyap
    function slashMarks(t, out = 0) {
      if (t < AB.o1 || out >= 1) return;
      const b = bandGeom(t);
      const F = bandFull();
      // di layar sempit/pendek dikecilkan & digeser supaya tidak keluar layar
      const k = Math.min(1, (W * 0.47) / (1.36 * F), (H * 0.46) / (0.86 * F)); // juga jangan menembus tepi atas layar
      ctx.save();
      bandXf(b);
      ctx.translate(-F * 0.1 * (1 - k), F * 0.12 * (1 - k));
      ctx.scale(k, k);
      BANG.forEach((m, i) => {
        const a = AB.o1 + i * 0.06;
        const q = easeOut(seg(t, a, a + 0.1));
        if (q <= 0) return;
        const cxm = m.bar.reduce((v, p) => v + p[0], 0) / 4;
        const cym = m.bar.reduce((v, p) => v + p[1], 0) / 4;
        ctx.save();
        ctx.translate(cxm * F, cym * F);
        const sc = lerp(1.7, 1, q) * (1 + 0.5 * out);
        ctx.translate(F * 0.45 * out * (1 + i * 0.3), -F * 0.35 * out);
        ctx.rotate(0.25 * out * (i ? -1 : 1));
        ctx.scale(sc, sc);
        ctx.translate(-cxm * F, -cym * F);
        ctx.globalAlpha = q * (1 - out);
        const shape = (dx, dy) => {
          ctx.beginPath();
          [m.bar, m.dot].forEach((poly) => {
            poly.forEach(([x, y], j) => (j ? ctx.lineTo(x * F + dx, y * F + dy) : ctx.moveTo(x * F + dx, y * F + dy)));
            ctx.closePath();
          });
        };
        // bayangan gelap
        shape(F * 0.021, F * 0.017);
        ctx.fillStyle = "rgba(0,8,22,0.55)";
        ctx.fill();
        // isi gelap tembus pandang + tepi putih
        shape(0, 0);
        ctx.fillStyle = "rgba(10,24,44,0.34)";
        ctx.fill();
        ctx.lineJoin = "miter";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, F * 0.009);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }

    function abyssScene(t, clean = false) {
      const vok = syncVid(t);
      // video belum siap di awal: pakai adegan kanvas. Sesudah itu adegan kanvas lama (berisi mata jam) tidak
      // dipakai lagi: bila video tersendat (HP lemah / seek), tetap lanjut dengan frame terakhir atau latar gelap.
      if (!vok && t < AB.eyeIn - 0.3) return sinking(t);
      const cam = camAbyss(t);
      fillAll("#000208");
      if (vid && vid.videoWidth) {
        try {
          cover(vid, vid.videoWidth, vid.videoHeight, 0.2, cam.z, cam.dy, cam.rot);
        } catch {}
      }
      // seberapa terang airnya: satu kurva halus yang mengikuti video menggelap (dangkal -> dalam)
      const lit = 1 - easeIO(seg(t, AB.dimStart, AB.dark));
      const live = easeOut(seg(t, AB.splash + 0.2, AB.splash + 0.9));
      causticLines(t, lit * live);
      rays(t, lit * live * 0.55);
      // jejak gelembung cepat sesaat setelah nyebur (menyambung gerak cipratan ke tenggelam)
      if (t > AB.splash && t < AB.splash + 3.4) {
        const s = t - AB.splash;
        for (let i = 0; i < 22; i++) {
          const age = s * (1.0 - (i % 5) * 0.09) + (i * 0.137) % 0.4;
          const y = H * (0.95 - age * 0.9);
          bubble(W * ((i * 0.23 + 0.12) % 0.6) + Math.sin(age * 6 + i) * W * 0.01, y, (2 + (i % 4) * 2.4) * U, (1 - seg(s, 2.0, 3.4)) * 0.8);
        }
      }
      // gelembung napas dari mulut + semburan di tiap ketukan
      if (t > AB.splash + 0.5 && t < AB.o2) {
        const [mx, my] = vpos(MOUTH[0], MOUTH[1]);
        const a = 1 - seg(t, AB.descend + 0.4, AB.o2);
        for (let i = 0; i < 9; i++) {
          const age = (t * 0.75 + i / 9) % 1;
          bubble(mx + Math.sin(age * 9 + i) * W * 0.01, my - age * H * 0.4, (2 + (i % 3) * 1.6) * U * (0.6 + age), a * (1 - age));
        }
        HITS.forEach((h, j) => {
          const age = t - h;
          if (age < 0 || age > 1.1) return;
          for (let i = 0; i < 5; i++) {
            const x = mx + Math.sin(i * 2.3 + j) * W * 0.025 + Math.sin(age * 7 + i) * W * 0.006;
            const y = my - easeOut(age / 1.1) * H * (0.22 + i * 0.07);
            bubble(x, y, (3 + ((i + j) % 3) * 2.2) * U, a * (1 - age / 1.1));
          }
        });
      }
      for (let i = 0; i < 14; i++) {
        const age = (t * 0.2 + i / 14) % 1;
        bubble(W * ((i * 0.173 + 0.31) % 1), H * (1.05 - age * 1.2), (2.5 + (i % 4) * 2.2) * U, 0.55 * lit * live);
      }
      let pulse = 0;
      HITS.forEach((h) => STRONG.has(h) && (pulse = Math.max(pulse, 1 - seg(t, h, h + 0.35))));
      pulse = Math.max(pulse, 1.1 * (1 - seg(t, AB.descend, AB.descend + 0.8)));
      if (pulse > 0) {
        const [mx, my] = vpos(0.25, 0.55);
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, M() * 0.9);
        g.addColorStop(0, `rgba(120,230,255,${0.2 * pulse})`);
        g.addColorStop(1, "rgba(120,230,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      const D = 1 - lit;
      if (D > 0.05) {
        ctx.fillStyle = "#cfefff";
        for (let i = 0; i < 60; i++) {
          const span = H * 1.3;
          const y = ((((i * 0.6180339) % 1) * span - t * H * 0.09) % span + span) % span - H * 0.15;
          ctx.globalAlpha = D * (0.15 + 0.3 * Math.abs(Math.sin(t * 2 + i)));
          ctx.fillRect(((i * 0.381966) % 1) * W + Math.sin(t * 0.7 + i) * W * 0.01, y, (1 + (i % 3)) * U, (1 + (i % 3)) * U);
        }
        ctx.globalAlpha = 1;
      }
      // dunia meredup bertahap mengikuti kedalaman, supaya mata jadi pusat perhatian
      ctx.fillStyle = `rgba(0,2,10,${0.5 * easeIn(seg(t, AB.dimStart, AB.dark)) + 0.2 * seg(t, AB.o1, AB.o2)})`;
      ctx.fillRect(0, 0, W, H);
      const eo = eyeAbyss(t);
      if (t >= AB.eyeIn) {
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, M() * 0.7);
        g.addColorStop(0, `rgba(40,110,230,${0.3 * seg(t, AB.o1, AB.o3) + 0.35 * eo.glow})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        bandScene(t, eo, clean);
      }
      const [bx, by] = flyPos(t);
      butterfly(bx, by, M() * 0.026, t, easeOut(seg(t, AB.descend, AB.descend + 0.5)) * (1 - seg(t, AB.gap - 0.1, AB.gap)), Math.sin(t * 1.7) * 0.25);
      blueFire(t, 0.55 * easeOut(seg(t, AB.o3, AB.gap)) + 0.6 * easeIn(seg(t, AB.gap, AB.impact)));
      if (clean) return;
      slashMarks(t);
      // kilat di kick drop
      const dq = seg(t, AB.drop, AB.drop + 0.16);
      if (dq > 0 && dq < 1) {
        ctx.fillStyle = `rgba(210,245,255,${0.55 * (1 - dq)})`;
        ctx.fillRect(0, 0, W, H);
      }
      // jeda hening: layar menggelap dari tepi & bergetar makin kuat (tarikan napas)
      const g2 = seg(t, AB.gap, AB.impact);
      if (g2 > 0) {
        const v = ctx.createRadialGradient(W / 2, H / 2, M() * (0.55 - 0.3 * g2), W / 2, H / 2, Math.hypot(W, H) * 0.6);
        v.addColorStop(0, "rgba(0,0,0,0)");
        v.addColorStop(1, `rgba(0,0,0,${0.85 * g2})`);
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, W, H);
      }
      if (t >= AB.o1 - 0.01) {
        // kilat kecil di tiap kick saat kelopak terbuka
        [AB.o1, AB.o2, AB.o3].forEach((h, i) => {
          const q = seg(t, h, h + 0.18);
          if (q > 0 && q < 1) {
            ctx.fillStyle = `rgba(180,235,255,${(0.12 + i * 0.06) * (1 - q)})`;
            ctx.fillRect(0, 0, W, H);
          }
        });
      }
    }

    let aSnap = null;
    let SH = null; // keping pita: dibuat sekali saat potret pita diambil
    // Pola pecah: kipas dari pusat mata, cincin makin jauh makin besar -> keping kecil di tengah, keping
    // raksasa di tepi. Hanya keping yang mengenai pita yang dipakai (yang di luar pita memang bukan kaca).
    function buildShards(b) {
      const r = rng(311);
      const C = [b.cx, b.cy];
      const D = Math.hypot(W, H) / 2;
      const n = 10;
      const radii = [0.085, 0.21, 0.42, 1.3];
      const base = r() * TAU;
      const ang = Array.from({ length: n }, (_, i) => base + ((i + (r() - 0.5) * 0.55) / n) * TAU);
      const P = radii.map((rr) => ang.map((a) => {
        const jit = ((r() - 0.5) * 0.35 * TAU) / n;
        const d = rr * D * (1 + (r() - 0.5) * 0.25);
        return [C[0] + Math.cos(a + jit) * d, C[1] + Math.sin(a + jit) * d];
      }));
      const polys = [];
      for (let i = 0; i < n; i++) {
        const i2 = (i + 1) % n;
        polys.push([C, P[0][i], P[0][i2]]);
        for (let j = 0; j < radii.length - 1; j++) {
          const a = P[j][i], bq = P[j][i2], c = P[j + 1][i2], d = P[j + 1][i];
          if (j >= 1 && r() < 0.55) {
            if (r() < 0.5) polys.push([a, bq, c], [a, c, d]);
            else polys.push([a, bq, d], [bq, c, d]);
          } else polys.push([a, bq, c, d]);
        }
      }
      const cells = [];
      polys.forEach((poly) => {
        const m = poly.length;
        const cx = poly.reduce((v, p) => v + p[0], 0) / m;
        const cy = poly.reduce((v, p) => v + p[1], 0) / m;
        const probes = [[cx, cy], ...poly];
        poly.forEach((p, k) => {
          const q = poly[(k + 1) % m];
          probes.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
        });
        if (!probes.some(([x, y]) => inBand(b, x, y))) return;
        const xs = poly.map((p) => p[0]);
        const ys = poly.map((p) => p[1]);
        const bx = clamp(Math.min(...xs), 0, W);
        const by = clamp(Math.min(...ys), 0, H);
        const bw = clamp(Math.max(...xs), 0, W) - bx;
        const bh = clamp(Math.max(...ys), 0, H) - by;
        if (bw < 1 || bh < 1) return;
        const dist = Math.hypot(cx - C[0], cy - C[1]);
        cells.push({
          poly, cx, cy, bx, by, bw, bh,
          q: clamp(dist / D, 0, 1.2),
          dir: dist < 4 ? r() * TAU : Math.atan2(cy - C[1], cx - C[0]) + (r() - 0.5) * 0.35,
          R: Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cy))),
          spin: (r() - 0.5) * 2,
          ax: r() * Math.PI,
          w: 1.0 + r() * 3.0,
          ph0: (r() - 0.5) * 0.7,
          lp: r() * TAU,
          kick: r(),
          away: dist < D * 0.2 && r() < 0.45,
        });
      });
      return { cells, band: b, k: aSnap ? aSnap.width / W : dpr };
    }
    // Pita pecah seketika: keping besar terbang ke kamera dan keluar layar, berputar 3D (sisi depan membawa
    // gambar pita, sisi belakang biru tua), berkilat putih saat menghadap cahaya. Tanpa garis tepi tebal.
    function bandShards(t) {
      if (!SH || !aSnap) return;
      const t0 = IMPACT();
      const D = Math.hypot(W, H) / 2;
      const sb = SH.band;
      const K = SH.k;
      let alive = false;
      SH.cells.forEach((c) => {
        const st = t0 + c.q * 0.035; // retakan menjalar dari tengah dalam sekejap
        const k = seg(t, st, st + 0.8);
        if (k >= 1) return;
        alive = true;
        const e = 1 - Math.pow(1 - k, 3.2);
        const out = D * e * (0.22 + 1.1 * c.q + 0.25 * c.kick);
        const px = c.cx + Math.cos(c.dir) * out;
        const py = c.cy + Math.sin(c.dir) * out + e * e * H * 0.06 * c.kick;
        const z = c.away ? 1 - 0.55 * e : 1 + e * c.q * (1.4 + 2.6 * c.kick);
        const ph = c.ph0 + e * c.w;
        const fl = Math.cos(ph);
        const rad = c.R * z * 1.1;
        if (px + rad < 0 || px - rad > W || py + rad < 0 || py - rad > H) return;
        ctx.save();
        ctx.globalAlpha = 1 - seg(k, 0.6, 1);
        ctx.translate(px, py);
        ctx.rotate(c.spin * e * 1.8);
        ctx.rotate(c.ax);
        ctx.scale(Math.max(0.06, Math.abs(fl)) * z, z);
        ctx.rotate(-c.ax);
        ctx.translate(-c.cx, -c.cy);
        path(c.poly);
        ctx.clip();
        ctx.save();
        bandXf(sb);
        bandPath(sb);
        ctx.restore();
        ctx.clip();
        if (fl > 0) {
          ctx.drawImage(aSnap, c.bx * K, c.by * K, c.bw * K, c.bh * K, c.bx, c.by, c.bw, c.bh);
          const lit = Math.pow(Math.max(0, Math.sin(ph + c.lp)), 6);
          const side = Math.pow(1 - fl, 2);
          const wa = Math.min(1, 0.95 * lit + 0.75 * side);
          if (wa > 0.01) {
            ctx.fillStyle = `rgba(236,250,255,${wa})`;
            ctx.fillRect(c.bx, c.by, c.bw, c.bh);
          }
        } else {
          const g = ctx.createLinearGradient(c.bx, c.by, c.bx + c.bw, c.by + c.bh);
          g.addColorStop(0, "#1c4fb6");
          g.addColorStop(1, "#06185a");
          ctx.fillStyle = g;
          ctx.fillRect(c.bx, c.by, c.bw, c.bh);
          const side = Math.pow(1 + fl, 2) * 0.8;
          if (side > 0.01) {
            ctx.fillStyle = `rgba(200,240,255,${side})`;
            ctx.fillRect(c.bx, c.by, c.bw, c.bh);
          }
        }
        // tepi kaca tipis, makin terang saat keping miring
        path(c.poly);
        ctx.strokeStyle = `rgba(240,253,255,${0.2 + 0.6 * (1 - Math.abs(fl))})`;
        ctx.lineWidth = (2.4 * U) / z;
        ctx.stroke();
        ctx.restore();
      });
      // serpih kecil berkilat dari pita
      const k = seg(t, t0, t0 + 0.95);
      if (k >= 1 || !alive) return;
      const e = 1 - Math.pow(1 - k, 3);
      const r = rng(77);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 110; i++) {
        const an = r() * TAU;
        const sp = (0.15 + r() * 1.1) * D * 0.8;
        const x = sb.cx + Math.cos(an) * sp * e;
        const y = sb.cy + Math.sin(an) * sp * e * 0.55 + e * e * H * 0.2 * r();
        const sz = (2 + r() * 6) * U * (1 + e);
        const tw = 0.5 + 0.5 * Math.sin(t * 40 + i);
        ctx.globalAlpha = (1 - k) * (0.4 + 0.6 * tw);
        ctx.fillStyle = i % 3 ? "#bff3ff" : "#ffffff";
        ctx.beginPath();
        const a0 = r() * TAU + t * 8 * (r() - 0.5);
        ctx.moveTo(x + Math.cos(a0) * sz * 1.6, y + Math.sin(a0) * sz * 1.6);
        ctx.lineTo(x + Math.cos(a0 + 2.6) * sz * 0.5, y + Math.sin(a0 + 2.6) * sz * 0.5);
        ctx.lineTo(x + Math.cos(a0 + 3.7) * sz * 0.4, y + Math.sin(a0 + 3.7) * sz * 0.4);
        ctx.fill();
      }
      ctx.restore();
    }

    /* impact frames ala anime: 4 frame kontras tinggi yang berganti keras tepat di dentuman, sebelum kaca meledak */
    const IF_DUR = AB.reveal - AB.impact; // impact frames tepat sebelum "time will tell"
    let tones = null;
    // ubah gambar jadi dua nada (seperti panel manga) lewat ambang terang; dibuat sekali saat dentuman
    function toneOf(src, thr, dark, light) {
      const w = Math.min(960, src.width);
      const h = Math.round((src.height * w) / src.width);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d");
      x.drawImage(src, 0, 0, w, h);
      try {
        const d = x.getImageData(0, 0, w, h);
        const p = d.data;
        for (let i = 0; i < p.length; i += 4) {
          const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
          const col = l > thr ? light : dark;
          p[i] = col[0];
          p[i + 1] = col[1];
          p[i + 2] = col[2];
          p[i + 3] = 255;
        }
        x.putImageData(d, 0, 0);
      } catch {}
      return c;
    }
    // pengaman: bila frame karakter belum tersimpan (mis. intro dimulai terlambat), ambil dari video sekali
    let heroAsk = false;
    function ensureHero() {
      if (heroCv || heroAsk || !vid || !vidOk) return;
      heroAsk = true;
      try {
        vid.pause();
        vid.addEventListener(
          "seeked",
          () => {
            try {
              const c = document.createElement("canvas");
              c.width = vid.videoWidth;
              c.height = vid.videoHeight;
              c.getContext("2d").drawImage(vid, 0, 0);
              heroCv = c;
              tones = null; // buat ulang dengan gambar karakter
            } catch {}
          },
          { once: true }
        );
        vid.currentTime = 2.0;
      } catch {}
    }
    function makeTones() {
      const hero = heroCv || aSnap;
      tones = {
        eye: toneOf(aSnap, 0.5, [0, 0, 0], [255, 255, 255]),
        eyeN: toneOf(aSnap, 0.5, [255, 255, 255], [2, 4, 14]),
        manga: toneOf(hero, 0.42, [4, 6, 14], [250, 252, 255]),
        cyan: toneOf(hero, 0.42, [94, 231, 255], [2, 4, 14]),
      };
    }
    // semburan duri dari tengah (garis tajam khas impact frame)
    function burst(col, n, r0, wMax, seed, rot = 0) {
      const r = rng(seed);
      const D2 = Math.hypot(W, H);
      ctx.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const an = (i / n) * TAU + rot + (r() - 0.5) * 0.12;
        const w = (0.004 + r() * wMax) * TAU;
        const rin = M() * r0 * (0.6 + r() * 0.8);
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(an) * rin, H / 2 + Math.sin(an) * rin);
        ctx.lineTo(W / 2 + Math.cos(an - w) * D2, H / 2 + Math.sin(an - w) * D2);
        ctx.lineTo(W / 2 + Math.cos(an + w) * D2, H / 2 + Math.sin(an + w) * D2);
        ctx.closePath();
        ctx.fill();
      }
    }
    // retak kaca sebagai tinta tebal (dipakai di impact frames)
    function inkCracks(col, mul) {
      if (SH) {
        // garis pecah = tepi keping pita yang sebentar lagi lepas
        ctx.save();
        ctx.save();
        bandXf(SH.band);
        bandPath(SH.band);
        ctx.restore();
        ctx.clip();
        ctx.strokeStyle = col;
        ctx.lineJoin = "round";
        ctx.lineWidth = 1.5 * mul * U;
        SH.cells.forEach((c) => {
          path(c.poly);
          ctx.stroke();
        });
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      G.rays.forEach((ry) => {
        ctx.lineWidth = ry.w * mul * U;
        ctx.beginPath();
        ry.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      });
      ctx.lineWidth = 1.6 * mul * U;
      G.rings.forEach((g) => {
        ctx.beginPath();
        ctx.moveTo(g.a[0], g.a[1]);
        ctx.quadraticCurveTo(g.m[0], g.m[1], g.b[0], g.b[1]);
        ctx.stroke();
      });
      ctx.restore();
    }
    // bilah diagonal hitam raksasa khas transisi P3R
    function slabs(col, edge, seed) {
      const r = rng(seed);
      const D2 = Math.hypot(W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.62 + (r() - 0.5) * 0.2);
      for (let i = 0; i < 3; i++) {
        const y = (r() - 0.5) * H * 1.1;
        const h = H * (0.1 + r() * 0.22);
        ctx.fillStyle = col;
        ctx.fillRect(-D2, y, D2 * 2, h);
        ctx.fillStyle = edge;
        ctx.fillRect(-D2, y - 5 * U, D2 * 2, 3 * U);
      }
      ctx.restore();
    }
    // garis kecepatan memusat
    function speedLines(col, n, seed, r0 = 0.22) {
      const r = rng(seed);
      const D2 = Math.hypot(W, H);
      ctx.strokeStyle = col;
      for (let i = 0; i < n; i++) {
        const an = r() * TAU;
        const a = M() * (r0 + r() * 0.3);
        ctx.lineWidth = (1 + r() * 4) * U;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(an) * a, H / 2 + Math.sin(an) * a);
        ctx.lineTo(W / 2 + Math.cos(an) * D2, H / 2 + Math.sin(an) * D2);
        ctx.stroke();
      }
    }
    // 7 frame kontras tinggi yang berganti sangat cepat (±45 ms) dengan guncangan & zoom memukul
    function impactFrames(dt) {
      ensureHero();
      if (!tones) makeTones();
      const NF = 7;
      const f = Math.min(NF - 1, Math.floor(dt / (IF_DUR / NF)));
      const jit = [30, 22, 26, 18, 24, 16, 10][f] * U;
      const r = rng(91 + f);
      const jx = (r() - 0.5) * jit * 2;
      const jy = (r() - 0.5) * jit * 2;
      const z = [1.0, 1.1, 1.04, 1.16, 1.26, 1.18, 1.36][f] + dt * 0.6;
      const rot = [0, 0.03, -0.05, 0.02, -0.03, 0.05, 0][f];
      ctx.save();
      ctx.translate(W / 2 + jx, H / 2 + jy);
      ctx.rotate(rot);
      ctx.scale(z, z);
      ctx.translate(-W / 2, -H / 2);
      const hero = (img, zz) => (heroCv ? cover(img, img.width, img.height, 0.2, zz) : ctx.drawImage(img, 0, 0, W, H));
      if (f === 0) {
        // hantaman: putih penuh, duri hitam tebal
        fillAll("#ffffff");
        burst("#02040e", 38, 0.16, 0.02, 7);
        inkCracks("#02040e", 2.2);
      } else if (f === 1) {
        // negatif mata: hitam, mata putih, garis kecepatan + cincin kejut
        fillAll("#000000");
        ctx.drawImage(tones.eye, 0, 0, W, H);
        burst("#ffffff", 52, 0.24, 0.01, 11);
        ctx.strokeStyle = "#ffffff";
        [0.18, 0.3, 0.46].forEach((q, i) => {
          ctx.lineWidth = (10 - i * 3) * U;
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, M() * q, 0, TAU);
          ctx.stroke();
        });
      } else if (f === 2) {
        // panel manga + bilah diagonal hitam P3R
        hero(tones.manga, 1.08);
        slabs("#02040e", "#ffffff", 5);
      } else if (f === 3) {
        // dua nada cyan + bayangan ganda (kesan getar kamera) + garis kecepatan
        hero(tones.cyan, 1.16);
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(18 * U, -10 * U);
        hero(tones.cyan, 1.16);
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        speedLines("rgba(230,252,255,0.85)", 70, 21);
        ctx.restore();
      } else if (f === 4) {
        // negatif terbalik: putih, mata hitam, jaring retak hitam tebal
        fillAll("#ffffff");
        ctx.drawImage(tones.eyeN, 0, 0, W, H);
        inkCracks("#02040e", 3.2);
      } else if (f === 5) {
        // keping kaca putih meledak di atas hitam
        fillAll("#02040e");
        ctx.save();
        const cellsIF = SH ? SH.cells : G.cells;
        const cIF = SH ? [SH.band.cx, SH.band.cy] : G.C;
        cellsIF.forEach((c) => {
          const dx = c.cx - cIF[0];
          const dy = c.cy - cIF[1];
          ctx.save();
          ctx.translate(dx * 0.1, dy * 0.1);
          path(c.poly);
          ctx.fillStyle = (SH ? Math.sin(c.lp) > 0.2 : c.sheen > 0.5) ? "#ffffff" : "#5ee7ff";
          ctx.fill();
          ctx.strokeStyle = "#02040e";
          ctx.lineWidth = 5 * U;
          ctx.stroke();
          ctx.restore();
        });
        ctx.restore();
        slabs("#02040e", "#5ee7ff", 9);
      } else {
        // putih menyilaukan dengan duri tipis rapat
        fillAll("#ffffff");
        burst("#02040e", 80, 0.36, 0.0025, 33, 0.2);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, M() * 0.3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // layar akhir: frame terang dari video (karakter terbalik di air, gaya menu P3R) + nama
    function abyssFinale(t) {
      const t0 = IMPACT();
      if (t < t0 + IF_DUR) return impactFrames(t - t0);
      const te = t - IF_DUR; // waktu efek ledakan dimulai setelah impact frames
      ensureHero();
      const [shx, shy, pz] = impactShake(te);
      ctx.save();
      ctx.translate(W / 2 + shx, H / 2 + shy);
      ctx.scale(pz, pz);
      ctx.translate(-W / 2, -H / 2);
      fillAll("#03165e");
      // hentakan zoom mereda, lalu dorongan pelan terus-menerus selama nama ditahan
      const z = lerp(1.14, 1.03, easeOut(seg(t, t0, t0 + 1.4))) + 0.07 * easeIO(seg(t, t0 + 1.4, T.out)) + 0.008 * Math.sin(t * 0.9);
      if (heroCv) cover(heroCv, heroCv.width, heroCv.height, 0.2, z, Math.sin(t * 1.2) * H * 0.006);
      else seaBg(0.12);
      causticLines(t, 1);
      rays(t, 0.6);
      for (let i = 0; i < 16; i++) {
        const age = (t * 0.25 + i / 16) % 1;
        bubble(W * ((i * 0.137 + 0.2) % 1), H * (1.05 - age * 1.2), (3 + (i % 4) * 2.5) * U, 0.75);
      }
      const narrow = W < 700;
      // bayangan supaya nama terbaca di atas air
      const sh = narrow ? ctx.createLinearGradient(0, H * 0.6, 0, H) : ctx.createLinearGradient(W * 0.42, 0, W, 0);
      sh.addColorStop(0, "rgba(2,12,46,0)");
      sh.addColorStop(1, narrow ? "rgba(2,12,46,0.75)" : "rgba(2,12,46,0.55)");
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, W, H);
      const ft = seg(t, T.plate, T.out);
      butterfly(lerp(W * 0.3, W * 0.95, easeIO(ft)) + Math.sin(t * 2) * W * 0.02, lerp(H * 0.75, -H * 0.05, easeIn(ft)), M() * 0.026, t, easeOut(seg(t, t0 + 0.3, t0 + 0.6)), 0.3);
      const fs = clamp(Math.min(W * 0.072, H * 0.1), 30, 90);
      const x0 = narrow ? W * 0.06 : W * 0.54;
      const y0 = narrow ? H * 0.76 : H * 0.36;
      const p0 = T.plate - 0.15;
      ctx.save();
      ctx.globalAlpha = easeOut(seg(t, p0, p0 + 0.3));
      ctx.font = `700 ${fs * 0.24}px "Courier New", monospace`;
      ctx.fillStyle = "#bff3ff";
      ctx.fillText("PORTOFOLIO  //  2026", x0, y0 - fs * 0.3);
      ctx.restore();
      let y = y0;
      [["VASSELL", "#f2fbff"], ["ENHA", "#5ee7ff"], ["ATTHAYYA", "#f2fbff"]].forEach(([txt, bg], i) => {
        const p = easeOut(seg(t, p0 + 0.05 + i * 0.09, p0 + 0.35 + i * 0.09));
        y += slab(txt, x0 + (i === 1 ? fs * 0.45 : 0), y, fs, bg, "#061a44", p) + fs * 0.1;
      });
      const r = easeOut(seg(t, p0 + 0.4, p0 + 0.7));
      if (r > 0) {
        ctx.save();
        ctx.globalAlpha = r;
        ctx.fillStyle = "#5ee7ff";
        ctx.fillRect(x0, y + fs * 0.15, fs * 3.2 * r, 3 * U);
        ctx.font = `700 ${fs * 0.26}px "Courier New", monospace`;
        ctx.fillStyle = "#f2fbff";
        ctx.fillText("FULL STACK DEVELOPER", x0, y + fs * 0.6);
        ctx.restore();
      }
      // kilau menyapu nama tepat di "Longer we wait"
      const sw = seg(t, AB.longer, AB.longer + 0.75);
      if (sw > 0 && sw < 1) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const bx = x0 - fs + easeIO(sw) * fs * 9;
        const g = ctx.createLinearGradient(bx - fs * 1.2, 0, bx + fs * 1.2, 0);
        g.addColorStop(0, "rgba(200,245,255,0)");
        g.addColorStop(0.5, `rgba(220,250,255,${0.55 * Math.sin(sw * Math.PI)})`);
        g.addColorStop(1, "rgba(200,245,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x0 - fs, y0 - fs * 0.7, fs * 9, y - y0 + fs * 1.5);
        ctx.restore();
      }
      ctx.restore();
      impactFx(te, true);
      bandShards(te);
      slashMarks(te, seg(te, IMPACT(), IMPACT() + 0.3));
    }

    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fillAll("#00040b");
      if (OPENING === "abyss" && vid) {
        if (t < IMPACT()) {
          const g =
            t < AB.drop ? 0.45 * seg(t, AB.gap, AB.drop)
            : t < AB.only ? 0.45 + 0.4 * (1 - seg(t, AB.drop, AB.drop + 0.25))
            : 0.55 + 0.45 * seg(t, AB.only, AB.impact);
          if (g > 0) {
            const a = g * g * U * 12;
            ctx.translate(Math.sin(t * 190) * a, Math.cos(t * 170) * a);
          }
          return abyssScene(t);
        }
        if (!aSnap) {
          // potret pita (sesudah "!!" mendarat, tanpa vinyet/kilat): dipakai keping kaca & impact frames
          const SNAP_T = AB.impact - 0.05;
          abyssScene(SNAP_T, true);
          aSnap = document.createElement("canvas");
          aSnap.width = canvas.width;
          aSnap.height = canvas.height;
          aSnap.getContext("2d").drawImage(canvas, 0, 0);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          SH = buildShards(bandGeom(SNAP_T));
        }
        return abyssFinale(t);
      }
      if (OPENING === "sinking" || OPENING === "abyss") return t < T.flash ? sinking(t) : sinkFinale(t);
      if (t < T.flash) return midnight(t);
      if (!snap) {
        midnight(T.flash - 0.001);
        snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        snap.getContext("2d").drawImage(canvas, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      finale(t);
      shards(t);
    }

    /* ----- jam + audio ----- */
    function clock() {
      if (window.__introDebug && typeof window.__introT === "number") return window.__introT; // uji: bekukan waktu
      const pnow = performance.now();
      let t = aT + (pnow - aPerf) / 1000;
      if (musicOn && !audio.paused && !audio.seeking && audio.readyState >= 3) {
        const now = audio.currentTime - P0;
        if (now !== audLast) {
          audLast = now;
          audPerf = pnow;
        }
        // lagu tersendat (jaringan lambat / browser in-app): animasi jalan sendiri, jangan ikut membeku
        const stalled = pnow - audPerf > 250;
        if (!stalled && now - t > 0.07) {
          aT = now;
          aPerf = pnow;
          t = now;
        } else if (!stalled && t - now > 0.25) {
          try {
            audio.currentTime = P0 + t; // lagu tertinggal: susulkan lagunya, bukan memundurkan gambar
          } catch {}
        }
      }
      return t;
    }
    // soft: dentuman pecah kaca dibiarkan memudar sebentar (dipakai saat opening dipotong ke section)
    function stopSfx(soft) {
      try {
        if (soft && sfxGain && sfxNode) {
          const c = sfxGain.context;
          sfxGain.gain.setTargetAtTime(0, c.currentTime, 0.28);
          sfxNode.stop(c.currentTime + 1.4);
        } else sfxNode?.stop();
      } catch {}
      sfxNode = null;
      sfxGain = null;
    }
    function startSfx(t) {
      if (sfxNode || !sfxBuf || t >= sfxBuf.duration - 0.05) return;
      const o = sfxOutput();
      if (!o) return;
      try {
        sfxNode = o.ctx.createBufferSource();
        sfxNode.buffer = sfxBuf;
        const g = o.ctx.createGain();
        g.gain.value = SFX_GAIN;
        sfxGain = g;
        sfxNode.connect(g).connect(o.out);
        sfxNode.start(0, Math.max(0, t));
      } catch {}
    }
    // Musik makin teredam (low-pass) seiring tenggelam ke dasar, lalu jernih lagi tepat di kick drop.
    // Elemen audio musik disambungkan sekali ke Web Audio (disimpan di audio.__lp, dipakai ulang Jukebox).
    function muffleHz(t) {
      if (OPENING !== "abyss" || t >= AB.drop) return 20000;
      const k = easeIO(seg(t, AB.dimStart, AB.dark));
      const k2 = seg(t, AB.dark, AB.gap);
      return 20000 * Math.pow(650 / 20000, k) * Math.pow(380 / 650, k2);
    }
    let lp = null;
    function setMuffle(t) {
      if (!audio) return;
      if (!lp) {
        const o = sfxOutput();
        if (!o || o.ctx.state !== "running") return;
        try {
          if (!audio.__lp) {
            const srcNode = o.ctx.createMediaElementSource(audio);
            const f = o.ctx.createBiquadFilter();
            f.type = "lowpass";
            f.Q.value = 0.9;
            f.frequency.value = 20000;
            srcNode.connect(f).connect(o.ctx.destination);
            audio.__lp = f;
          }
          lp = audio.__lp;
        } catch {
          return;
        }
      }
      const hz = muffleHz(t);
      lp.frequency.setTargetAtTime(hz, lp.context.currentTime, hz >= 20000 ? 0.01 : 0.08);
    }
    // Lengkung volume musik: masuk pelan-pelan, bengkak sesaat menjelang & sesudah potret
    // muncul (klimaks "As the Black Feathers Fall" ini jatuh di pertengahan lagu), lalu
    // turun lagi ke level dasar supaya pas Jukebox mengambil alih, suaranya mulus.
    function envelope(t) {
      // musik mati (bawaan): lagu tetap berjalan senyap sebagai penanda waktu opening
      const bv = musicMuted() ? 0 : baseVol;
      const v = bv * OPEN_MUSIC;
      const fadeIn = easeOut(seg(t, startAt, startAt + (startAt ? 1.1 : FADE))); // masuk dari menu: naik lebih cepat
      if (t < AB.reveal) {
        // cut-in summon: lagu diredam pelan (tidak berhenti) supaya SFX summon terdengar, lalu naik lagi
        // selama impact frames sehingga pecah kaca kena penuh di "TIME will tell"
        const low = lerp(1, 0.22, easeOut(seg(t, AB.eyeIn - 0.1, AB.eyeIn + 0.35)));
        const up = easeIn(seg(t, AB.impact - 0.15, AB.reveal));
        return lerp(v * fadeIn * low, Math.min(1, v * 1.3), up);
      }
      // "TIME will tell": kaca pecah, musik penuh dengan sedikit lonjakan, mereda, lalu ke level Jukebox
      const peak = Math.min(1, v * 1.3);
      const settle = AB.reveal + 1.4;
      if (t < settle) return peak + (v - peak) * easeIO(seg(t, AB.reveal + 0.2, settle));
      return v + (bv - v) * easeIO(seg(t, settle, T.out));
    }
    function playFromCue() {
      lateMusic = false;
      if (musicMuted()) return; // musik bawaan mati: opening tetap jalan, hanya tanpa lagu
      try {
        audio.currentTime = at;
      } catch {}
      audio.muted = false;
      audio.volume = baseVol; // tanpa ini volume bisa tertinggal 0 (envelope hanya jalan selama intro)
      audio.play().catch(() => {
        // ditolak browser: coba lagi di interaksi berikutnya
        lateMusic = true;
        unlocked = false;
        listen();
      });
    }
    // Browser baru mengizinkan suara setelah ada interaksi (klik / tombol / sentuh).
    // Sampai itu terjadi intro berjalan senyap; begitu ada interaksi, suara menyusul di posisi yang pas.
    const UNLOCK = ["pointerdown", "pointerup", "click", "keydown", "touchend"];
    function listen() {
      UNLOCK.forEach((e) => window.addEventListener(e, unlock));
    }
    function unlock(e) {
      if (unlocked) return;
      unlocked = true;
      UNLOCK.forEach((ev) => window.removeEventListener(ev, unlock));
      if (!audio && dead) return;
      if (dead && e?.target?.closest?.("[data-bgm]")) return; // tombol Jukebox mengurus sendiri
      if (dead) {
        // intro sudah selesai tanpa interaksi: nyalakan musik sekarang.
        // Masih berjalan senyap -> tinggal dibunyikan; sudah berhenti (dijeda browser) -> mulai dari bagian puncak.
        if (!audio.paused) {
          audio.muted = false;
          if (audio.volume < 0.02) audio.volume = baseVol;
        } else playFromCue();
        return;
      }
      if (!running) return;
      const t = Math.max(0, clock());
      startSfx(t);
      if (audio && lateMusic && t < T.art) {
        lateMusic = false;
        try {
          audio.currentTime = P0 + t;
        } catch {}
        audio.muted = t < T.music;
        audio.play().then(() => (musicOn = true)).catch(() => (lateMusic = true));
      }
    }
    function finish() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(outTimer);
      clearTimeout(waitTimer);
      stopSfx(exiting && toSection());
      if (audio?.__lp) audio.__lp.frequency.value = 20000; // LEWATI di tengah: musik langsung jernih
      if (audio) {
        audio.removeEventListener("loadedmetadata", seek);
        if (musicMuted()) audio.pause(); // lagu pembuka hanya dipakai sebagai jam; jangan diteruskan ke Jukebox
        else if (unlocked) {
          if (musicOn && !audio.paused) {
            audio.muted = false;
            if (audio.volume < 0.02) audio.volume = baseVol;
          } else playFromCue();
        }
        // belum ada interaksi: musik menunggu di unlock()
      }
      endIntro();
      window.dispatchEvent(new Event("p3:intro-end")); // lagu menu ikut berhenti (mis. Esc / Lewati)
      jump();
      requestAnimationFrame(jump); // ulangi sesudah overflow halaman dibuka kembali
    }
    function frame() {
      if (dead) return;
      const t = Math.max(0, clock());
      // dipotong ke section: bekukan frame terakhir impact (kaca pecah) selama transisi keluar
      if (!(exiting && cutAt() < T.out && t > cutAt())) draw(t);
      if (window.__introDebug) canvas.dataset.t = t.toFixed(3);
      if (unlocked && musicOn && audio.muted && t >= T.music) audio.muted = false;
      if (unlocked && lateMusic && t >= T.art) playFromCue();
      if (musicOn && !audio.muted) {
        audio.volume = envelope(t);
        setMuffle(t);
      }
      if (t >= cutAt() && !exiting) {
        exiting = true;
        jump();
        const cut = cutAt() < T.out;
        wrap.current?.classList.add("out");
        if (cut) wrap.current?.classList.add("cut");
        outTimer = setTimeout(finish, cut ? 620 : 650);
      }
      raf = requestAnimationFrame(frame);
    }
    function begin(t0) {
      if (running || dead) return;
      running = true;
      clearTimeout(waitTimer);
      aT = t0;
      aPerf = performance.now();
      if (unlocked) startSfx(t0);
      raf = requestAnimationFrame(frame);
    }
    // Langsung jalan saat halaman dibuka. Lagu diputar senyap dulu sebagai jam (autoplay senyap diizinkan browser).
    function start() {
      if (running || dead) return;
      size();
      draw(startAt);
      if (!audio) return begin(startAt);
      const go = () => {
        if (running || dead) return;
        if (Math.abs(audio.currentTime - (P0 + startAt)) > 0.08) {
          // metadata baru masuk: lompat ke posisi yang benar dulu
          audio.addEventListener("seeked", go, { once: true });
          seek();
          return;
        }
        musicOn = true;
        begin(Math.max(startAt, audio.currentTime - P0));
      };
      const fallback = () => {
        if (running || dead) return;
        audio.removeEventListener("playing", go);
        audio.removeEventListener("seeked", go);
        audio.pause();
        lateMusic = true;
        begin(startAt);
      };
      audio.addEventListener("playing", go, { once: true });
      audio.muted = true;
      audio.play().catch(fallback);
      waitTimer = setTimeout(fallback, 1500);
    }

    // Esc melewati opening hanya saat opening sedang diputar (di layar judul/start menu Esc = kembali)
    const key = (e) => {
      if (e.key === "Escape" && running) finish();
    };
    const onResize = () => running && size();
    window.addEventListener("keydown", key);
    window.addEventListener("resize", onResize);
    listen();
    // Uji cepat: kalau browser mengizinkan suara tanpa interaksi (situs sudah "dipercaya"),
    // langsung buka kunci supaya musik pembuka terdengar sejak awal tanpa menunggu klik.
    if (!unlocked) {
      try {
        const probe = new Audio("/sfx/click.mp3");
        probe.volume = 0.001;
        probe
          .play()
          .then(() => {
            probe.pause();
            unlock();
          })
          .catch(() => {});
      } catch {}
    }
    // Opening baru dimulai setelah pengunjung memilih menu. Klik itu sekaligus membuka izin suara browser.
    // Pilih section di menu (bukan "Mulai"): opening tidak diputar sama sekali. Matikan semua yang
    // disiapkan intro (lagu opening, SFX, pemicu suara) tanpa menyentuh musik: lagu menu diteruskan Jukebox.
    function leave() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(outTimer);
      clearTimeout(waitTimer);
      stopSfx();
      unlocked = true;
      UNLOCK.forEach((ev) => window.removeEventListener(ev, unlock));
      if (audio) audio.removeEventListener("loadedmetadata", seek);
    }
    ctl.current = {
      skip: finish,
      leave,
      go: (href) => {
        if (running || dead) return;
        target = href;
        if (OPENING === "abyss") startAt = MENU_START;
        unlocked = true;
        UNLOCK.forEach((ev) => window.removeEventListener(ev, unlock));
        ready.then(vidPrimed).then(start);
      },
    };
    if (replay.current) {
      replay.current = false;
      ctl.current.go("#home");
    }

    return () => {
      const wasDone = dead;
      dead = true; // mode Strict (dev) memasang efek dua kali: efek pertama tidak boleh ikut menjalankan animasi
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      clearTimeout(outTimer);
      clearTimeout(waitTimer);
      stopSfx();
      try {
        rf?.dispose();
        if (audio?.__lp) audio.__lp.frequency.value = 20000; // jangan biarkan musik tertinggal teredam
        if (vid) {
          vid.pause();
          vid.removeAttribute("src");
          vid.load();
        }
      } catch {}
      if (!wasDone) {
        unlocked = true; // efek yang dibatalkan tidak boleh menyalakan audio
        UNLOCK.forEach((ev) => window.removeEventListener(ev, unlock));
        if (audio) {
          audio.removeEventListener("loadedmetadata", seek);
          audio.pause();
        }
      }
      ctl.current = null;
    };
  }, [src, at, theme, run]);

  const skip = () => (ctl.current ? ctl.current.skip() : endIntro());
  const router = useRouter();
  const [menu, setMenu] = useState(true);
  const [picked, setPicked] = useState(false);
  // "Return to Title" dari menu cepat: layar judul dipasang lagi dari awal (PRESS ANY BUTTON).
  // Timer kunjungan & preferensi tidak direset.
  const [tsStart, setTsStart] = useState("title");
  const [tsKey, setTsKey] = useState(0);
  useEffect(() => {
    const onQuit = () => {
      const root = document.documentElement;
      if (root.classList.contains("intro")) return;
      wrap.current?.classList.remove("out", "cut");
      root.classList.add("intro");
      setTsStart("title");
      setTsKey((k) => k + 1);
      setPicked(false);
      setMenu(true);
      setRun((r) => r + 1);
    };
    window.addEventListener("p3:quit-title", onQuit);
    return () => window.removeEventListener("p3:quit-title", onQuit);
  }, []);

  // putar ulang opening dari menu M: beranda disiapkan di bawah, overlay intro dipasang lagi
  useEffect(() => {
    const onReplay = () => {
      const root = document.documentElement;
      if (root.classList.contains("intro")) return;
      navTo(router, "/");
      wrap.current?.classList.remove("out", "cut");
      root.classList.add("intro");
      replay.current = true;
      setMenu(false);
      setPicked(true);
      setRun((r) => r + 1);
    };
    window.addEventListener("p3:play-opening", onReplay);
    return () => window.removeEventListener("p3:play-opening", onReplay);
  }, [router]);

  const choose = (href, pt) => {
    // "Opening": opening jalan di bawah menu; menu memudar di atasnya lalu dilepas (tanpa layar putih/gelap)
    if (href === "#opening") {
      setPicked(true);
      if (ctl.current?.go) ctl.current.go("#home");
      else endIntro();
      setTimeout(() => setMenu(false), 700);
      return;
    }
    // Enter Portfolio: layar loading ala P3R, lalu lagu berganti ke Color Your Night (crossfade)
    ctl.current?.leave?.();
    loadingWipe(async () => {
      flushSync(() => setMenu(false));
      endIntro();
      window.dispatchEvent(new Event("p3:intro-end"));
      playPortfolioSong(1400);
      await navTo(router, sectionHref(href));
    });
  };

  return (
    <div ref={wrap} className={`intro-ov${menu && !picked ? " is-menu" : ""}`} role="dialog" aria-modal="true" aria-label="Opening">
      <canvas ref={ref} className="intro-canvas" aria-hidden="true" />
      {menu && <TitleScreen key={tsKey} start={tsStart} onChoose={choose} />}
      <button type="button" className="intro-skip" onClick={skip}>
        <TT k="intro.skip" />
      </button>
    </div>
  );
}
