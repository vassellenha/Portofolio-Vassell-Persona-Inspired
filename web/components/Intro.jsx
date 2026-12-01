"use client";
// Pembuka situs, digambar di <canvas> dan disinkronkan ke audio:
//   Dark Hour: jam berlari ke 00:00 -> kaca biru pecah -> bulan hijau + peti mati muncul tiap dentuman
//   -> kilat putih, judul DARK HOUR -> zoom ke bulan -> ilustrasi + nama, tepat saat lagu masuk puncak.
// (versi lama P5, tidak dipakai lagi:)
//   langsung jalan saat halaman dibuka: tinta putih -> layar merah + siluet
//   -> kaca retak, siluet melompat, debu -> kolase keping berisi potongan ilustrasi -> pecah ke gelap
//   -> serangan beruntun (sapuan tinta hitam + kilatan bintang) -> bintang putih & merah
//   -> siluet mendarat, berdiri -> ilustrasi penuh + nama, tepat saat lagu masuk bagian puncak.
// Jam animasi mengikuti posisi lagu (lib/bgm.js), jadi gambar, SFX (public/sfx/intro.mp3) dan musik selalu serempak.
// Sekali per sesi; Esc / "Lewati" menutup. Dilewati sepenuhnya bila prefers-reduced-motion.
import { useEffect, useRef } from "react";
import { sharedAudio, samePath } from "../lib/bgm";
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
const SFX_GAIN = 0.3;
const MUSIC_VOL = 0.4; // bawaan: nyala pelan di opening

// Garis waktu (detik). Sama dengan garis waktu SFX di public/sfx/intro.mp3.
const T = {
  red: 0.125,
  crack: 0.5,
  jumps: [0.71, 0.79, 0.875, 0.92],
  collage: 1.146,
  glint: 1.21,
  shatter: 1.976,
  black: 2.1,
  redIn: 2.393,
  music: 2.425,
  attack: 2.476,
  giant: 4.37,
  white: 4.47,
  rstar: 4.75,
  rburst: 4.83,
  red2: 4.96,
  fall: 5.41,
  land: 5.6,
  rise: 5.9,
  stand: 6.25,
  snap: 6.68,
  zoom: 7.116,
  flash: 7.136,
  art: 7.178,
  plate: 7.5,
  out: 8.8,
};
const HITS = [2.69, 2.77, 2.84, 2.88, 2.93, 2.98, 3.04, 3.1, 3.16, 3.23, 3.27, 3.36, 3.43, 3.49, 3.56, 3.6, 3.65, 3.7, 3.78, 3.86, 3.94, 3.98, 4.05, 4.1, 4.14, 4.2, 4.25, 4.3];
const STRONG = new Set([2.69, 3.04, 3.16, 3.36, 3.49, 3.86, 3.94, 4.14, 4.25]);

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

/* ---------- geometri kaca retak ---------- */
function buildGlass(W, H, rand) {
  const C = [W * 0.43, H * 0.47];
  const D = Math.hypot(W, H);
  const NR = 9;
  const LV = [0, 0.07, 0.2, 0.42, 1.25];
  const P = [];
  for (let r = 0; r < NR; r++) {
    let a = (r / NR) * TAU + 0.35 + (rand() - 0.5) * 0.3;
    const row = [];
    for (let l = 0; l < LV.length; l++) {
      if (l === 0) row.push([C[0], C[1]]);
      else {
        a += (rand() - 0.5) * 0.16;
        const rr = LV[l] * D * (0.75 + rand() * 0.5);
        row.push([C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr * 0.9]);
      }
    }
    P.push(row);
  }
  const segs = [];
  const link = [];
  for (let r = 0; r < NR; r++) {
    for (let l = 0; l < LV.length - 1; l++) segs.push({ a: P[r][l], b: P[r][l + 1], w: l === 0 ? 2.2 + rand() * 2 : 1.5 + rand() * 5.5 });
    link.push([false, rand() < 0.92, rand() < 0.7, rand() < 0.45, true]);
  }
  const radial = segs.length;
  const cells = [];
  for (let r = 0; r < NR; r++) {
    const r2 = (r + 1) % NR;
    let from = 0;
    for (let l = 1; l < LV.length; l++) {
      if (!link[r][l]) continue;
      if (l < LV.length - 1) segs.push({ a: P[r][l], b: P[r2][l], w: 1 + rand() * 3.2 });
      const poly = [];
      for (let i = from; i <= l; i++) poly.push(P[r][i]);
      for (let i = l; i >= Math.max(from, 1); i--) poly.push(P[r2][i]);
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      cells.push({ poly, cx, cy, lv: l, shade: 43.5 + rand() * 6, tone: rand(), spin: (rand() - 0.5) * 1.8 });
      from = l;
    }
  }
  // retak cabang pendek
  for (let i = 0; i < 12; i++) {
    const s = segs[Math.floor(rand() * radial)];
    const k = 0.25 + rand() * 0.6;
    const a = [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k)];
    const an = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) + (rand() < 0.5 ? 1 : -1) * (0.5 + rand() * 0.6);
    const len = D * (0.03 + rand() * 0.07);
    segs.push({ a, b: [a[0] + Math.cos(an) * len, a[1] + Math.sin(an) * len], w: 1 + rand() * 2 });
  }
  return { C, D, cells, segs };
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
        const k = Math.min(1, (now - t0) / 1800);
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
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    let puffs = [];
    let smears = [];
    let flashes = [];
    let panels = [];
    const imgs = {};
    let darkCut = null;
    let coffins = [];
    let motes = [];
    const audio = src && P0 >= 0 ? sharedAudio() : null;

    /* ----- aset ----- */
    const load = (url) =>
      new Promise((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = url;
      });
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
      }
      assets = true;
    });
    const seek = () => {
      try {
        audio.currentTime = P0;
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
      coffins = HITS.map((t) => ({ t, x: W * (0.04 + r4() * 0.92), d: r4(), strong: STRONG.has(t) })).sort((a, b) => a.d - b.d);
      const r5 = rng(12);
      motes = Array.from({ length: 70 }, () => ({ x: r5(), y: r5(), s: 1.5 + r5() * 2.5, sp: 0.02 + r5() * 0.05, ph: r5() * 6 }));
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

    /* ===== Dark Hour ===== */
    const DKA = "#010a12";
    const ICE = "#bff3ff";
    const CYN = "#5ee7ff";
    const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    function sky() {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, DKA);
      g.addColorStop(0.55, "#04303a");
      g.addColorStop(1, "#02131a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    function vignette(a = 0.7) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      g.addColorStop(0, "rgba(0,8,12,0)");
      g.addColorStop(1, `rgba(0,8,12,${a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    function motesDraw(t) {
      ctx.fillStyle = "rgba(150,255,235,0.55)";
      motes.forEach((m) => {
        const y = (((m.y - t * m.sp) % 1) + 1) % 1;
        const x = m.x + Math.sin(t * 1.3 + m.ph) * 0.01;
        ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + m.ph));
        ctx.fillRect(x * W, y * H, m.s * U, m.s * U);
      });
      ctx.globalAlpha = 1;
    }

    // jam: detik berlari cepat dari 23:57 sampai tepat 00:00
    function clockScene(t) {
      sky();
      ctx.fillStyle = "rgba(20,200,170,0.07)";
      ctx.fillRect(0, 0, W, H);
      motesDraw(t);
      const p = seg(t, 0.05, 1.9);
      const s = lerp(86220, 86400, p < 1 ? easeIn(p) : 1);
      const R = Math.min(W * 0.34, H * 0.3);
      const cx = W / 2 + (p > 0.85 ? Math.sin(t * 90) * U * 3 : 0);
      const cy = H * 0.45;
      const a = easeOut(seg(t, 0, 0.18));
      ctx.save();
      ctx.globalAlpha = a;
      const halo = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2);
      halo.addColorStop(0, `rgba(94,231,255,${0.25 + 0.3 * p})`);
      halo.addColorStop(1, "rgba(94,231,255,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fillStyle = "rgba(2,18,26,0.92)";
      ctx.fill();
      ctx.strokeStyle = CYN;
      ctx.lineWidth = 5 * U;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.07, 0, TAU);
      ctx.lineWidth = 1.5 * U;
      ctx.globalAlpha = a * 0.6;
      ctx.stroke();
      ctx.globalAlpha = a;
      for (let i = 0; i < 60; i++) {
        const an = (i / 60) * TAU - Math.PI / 2;
        const big = i % 5 === 0;
        const r0 = R * (big ? 0.84 : 0.91);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0);
        ctx.lineTo(cx + Math.cos(an) * R * 0.97, cy + Math.sin(an) * R * 0.97);
        ctx.lineWidth = (big ? 3 : 1.2) * U;
        ctx.strokeStyle = big ? ICE : "rgba(94,231,255,0.5)";
        ctx.stroke();
      }
      ctx.fillStyle = ICE;
      ctx.font = `700 ${R * 0.13}px "Times New Roman", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ROMAN.forEach((r, i) => {
        const an = (i / 12) * TAU - Math.PI / 2;
        ctx.fillText(r, cx + Math.cos(an) * R * 0.7, cy + Math.sin(an) * R * 0.7);
      });
      const hand = (ang, len, w, col) => {
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(ang) * R * 0.1, cy - Math.sin(ang) * R * 0.1);
        ctx.lineTo(cx + Math.cos(ang) * R * len, cy + Math.sin(ang) * R * len);
        ctx.lineWidth = w * U;
        ctx.lineCap = "round";
        ctx.strokeStyle = col;
        ctx.stroke();
      };
      const q = -Math.PI / 2;
      hand(((s / 3600) % 12) / 12 * TAU + q, 0.46, 9, ICE);
      hand(((s / 60) % 60) / 60 * TAU + q, 0.72, 6, ICE);
      hand((s % 60) / 60 * TAU + q, 0.82, 2.5, CYN);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.045, 0, TAU);
      ctx.fillStyle = CYN;
      ctx.fill();
      const tot = Math.floor(s) % 86400;
      const pad = (n) => String(n).padStart(2, "0");
      const txt = `${pad(Math.floor(tot / 3600))}:${pad(Math.floor(tot / 60) % 60)}:${pad(tot % 60)}`;
      ctx.font = `700 ${R * 0.3}px "Courier New", monospace`;
      ctx.shadowColor = CYN;
      ctx.shadowBlur = 18 * U;
      ctx.fillStyle = ICE;
      ctx.fillText(txt, cx, cy + R * 1.38);
      ctx.restore();
      ctx.shadowBlur = 0;
      vignette(0.6);
    }

    function moonDisc(cx, cy, r) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 3.2);
      g.addColorStop(0, "rgba(140,255,220,0.5)");
      g.addColorStop(1, "rgba(0,60,70,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const d = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      d.addColorStop(0, "#f2fff8");
      d.addColorStop(1, "#8feed0");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fillStyle = d;
      ctx.fill();
      ctx.fillStyle = "rgba(40,150,130,0.18)";
      [[-0.35, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.4, -0.35, 0.09]].forEach(([x, y, k]) => {
        ctx.beginPath();
        ctx.arc(cx + x * r, cy + y * r, k * r, 0, TAU);
        ctx.fill();
      });
    }

    function coffin(c, t) {
      const k = easeOut(seg(t, c.t, c.t + 0.14));
      if (k <= 0) return;
      const base = H * (0.76 + c.d * 0.2);
      const h = H * (0.1 + c.d * 0.26) * (c.strong ? 1.12 : 1);
      const w = h * 0.38;
      const x = c.x;
      const y = base + (1 - k) * h * 0.45;
      const gl = 1 - seg(t, c.t, c.t + 0.28);
      if (gl > 0) {
        ctx.save();
        ctx.translate(x, base);
        ctx.scale(1, 0.28);
        const rr = h * (0.5 + (1 - gl) * (c.strong ? 1.6 : 0.9));
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, TAU);
        ctx.strokeStyle = `rgba(94,231,255,${gl * 0.9})`;
        ctx.lineWidth = (c.strong ? 6 : 3) * U;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = k;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.28, y - h);
      ctx.lineTo(x + w * 0.28, y - h);
      ctx.lineTo(x + w * 0.5, y - h * 0.72);
      ctx.lineTo(x + w * 0.36, y);
      ctx.lineTo(x - w * 0.36, y);
      ctx.lineTo(x - w * 0.5, y - h * 0.72);
      ctx.closePath();
      const g = ctx.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0);
      g.addColorStop(0, "#021015");
      g.addColorStop(0.5, "#08323c");
      g.addColorStop(1, "#021015");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, h * 0.012);
      ctx.strokeStyle = `rgba(94,231,255,${0.55 + gl * 0.45})`;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.9);
      ctx.lineTo(x, y - h * 0.18);
      ctx.moveTo(x - w * 0.2, y - h * 0.66);
      ctx.lineTo(x + w * 0.2, y - h * 0.66);
      ctx.strokeStyle = "rgba(94,231,255,0.35)";
      ctx.stroke();
      ctx.restore();
    }

    function world(t) {
      const zoom = 1 + 0.35 * easeIn(seg(t, T.snap, T.flash));
      sky();
      ctx.save();
      ctx.translate(W / 2, H * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H * 0.5);
      const rise = easeOut(seg(t, T.shatter, T.shatter + 0.7));
      const mr = H * 0.17 * (1 + 0.12 * seg(t, T.redIn, T.snap));
      const my = lerp(H * 0.6, H * 0.34, rise);
      moonDisc(W / 2, my, mr);
      const gy = H * 0.74;
      const gg = ctx.createLinearGradient(0, gy, 0, H);
      gg.addColorStop(0, "#04303a");
      gg.addColorStop(0.15, "#031a21");
      gg.addColorStop(1, "#010a0e");
      ctx.fillStyle = gg;
      ctx.fillRect(-W, gy, W * 3, H);
      ctx.fillStyle = "rgba(140,255,220,0.14)";
      ctx.beginPath();
      ctx.moveTo(W / 2 - mr * 0.5, gy);
      ctx.lineTo(W / 2 + mr * 0.5, gy);
      ctx.lineTo(W / 2 + mr * 1.4, H);
      ctx.lineTo(W / 2 - mr * 1.4, H);
      ctx.fill();
      ctx.fillStyle = "rgba(94,231,255,0.5)";
      ctx.fillRect(-W, gy - 1.5 * U, W * 3, 3 * U);
      coffins.forEach((c) => coffin(c, t));
      motesDraw(t);
      ctx.restore();
      ctx.fillStyle = "rgba(20,200,170,0.07)";
      ctx.fillRect(0, 0, W, H);
      vignette(0.65);
      // gelombang kejut + kilat putih
      if (t >= T.giant && t < T.red2) {
        const rr = easeOut(seg(t, T.giant, T.white + 0.35)) * Math.hypot(W, H);
        ctx.beginPath();
        ctx.arc(W / 2, my, rr, 0, TAU);
        ctx.strokeStyle = `rgba(94,231,255,${1 - seg(t, T.giant, T.white + 0.35)})`;
        ctx.lineWidth = 8 * U;
        ctx.stroke();
        const f = t < T.white ? seg(t, T.giant - 0.05, T.white) : 1 - seg(t, T.white, T.red2);
        if (f > 0) {
          ctx.fillStyle = `rgba(214,250,255,${f * 0.92})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
      title(t);
    }

    function title(t) {
      const a = easeOut(seg(t, T.land, T.land + 0.12)) * (1 - seg(t, T.snap + 0.2, T.flash - 0.05));
      if (a <= 0) return;
      const fs = clamp(W * 0.11, 40, 150);
      const sc = lerp(1.6, 1, easeOut(seg(t, T.land, T.land + 0.12)));
      const jit = t >= T.snap ? Math.sin(t * 160) * U * 4 : 0;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2 + jit, H * 0.52);
      ctx.scale(sc, sc);
      ctx.transform(1, 0, -0.2, 1, 0, 0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `italic 900 ${fs}px ${FONT}`;
      ctx.shadowColor = CYN;
      ctx.shadowBlur = 28 * U;
      ctx.lineWidth = fs * 0.06;
      ctx.strokeStyle = "#021015";
      ctx.strokeText("DARK HOUR", 0, 0);
      ctx.fillStyle = "#ecfbff";
      ctx.fillText("DARK HOUR", 0, 0);
      ctx.shadowBlur = 0;
      const b = easeOut(seg(t, T.rise, T.rise + 0.2));
      if (b > 0) {
        ctx.globalAlpha = a * b;
        ctx.font = `700 ${fs * 0.26}px "Courier New", monospace`;
        ctx.fillStyle = CYN;
        ctx.fillText("00:00", 0, fs * 0.78);
      }
      ctx.restore();
    }

    let snap = null;
    function shatter(t) {
      if (!snap) {
        clockScene(T.shatter - 0.005);
        snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        snap.getContext("2d").drawImage(canvas, 0, 0);
      }
      world(t);
      const k = seg(t, T.shatter, T.redIn);
      const e = easeIn(seg(k, 0.12, 1));
      G.cells.forEach((c) => {
        ctx.save();
        ctx.globalAlpha = 1 - seg(k, 0.6, 1);
        const dx = c.cx - G.C[0];
        const dy = c.cy - G.C[1];
        ctx.translate(c.cx + dx * e * 1.2, c.cy + dy * e * 1.2 + e * e * H * 0.6 * (0.5 + c.tone));
        ctx.rotate(c.spin * e * 1.5);
        ctx.translate(-c.cx, -c.cy);
        path(c.poly);
        ctx.save();
        ctx.clip();
        ctx.drawImage(snap, 0, 0, W, H);
        ctx.fillStyle = "rgba(94,231,255,0.12)";
        ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.restore();
        path(c.poly);
        ctx.strokeStyle = ICE;
        ctx.lineWidth = 1.6 * U;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.restore();
      });
      if (k < 0.2) {
        ctx.strokeStyle = `rgba(214,250,255,${1 - k * 4})`;
        ctx.lineWidth = 1.4 * U;
        G.segs.forEach((s) => {
          ctx.beginPath();
          ctx.moveTo(s.a[0], s.a[1]);
          ctx.lineTo(s.b[0], s.b[1]);
          ctx.stroke();
        });
      }
    }

    function nameplate(t) {
      const a = easeOut(seg(t, T.plate, T.plate + 0.4));
      const b = easeOut(seg(t, T.plate + 0.18, T.plate + 0.58));
      if (a <= 0) return;
      const x0 = Math.max(16, W * 0.05);
      const fs1 = clamp(W * 0.05, 22, 52);
      const fs2 = clamp(W * 0.024, 14, 24);
      const y1 = H - Math.max(28, H * 0.12) - fs2 * 2.2;
      const sk = -Math.tan((12 * Math.PI) / 180);
      const box = (txt, fs, y, bg, fg, p) => {
        ctx.save();
        ctx.globalAlpha = p;
        ctx.font = `italic 900 ${fs}px ${FONT}`;
        const label = txt.toUpperCase();
        const tw = ctx.measureText(label).width;
        const padX = fs * 0.5;
        const bh = fs * 1.35;
        const ox = x0 - (1 - p) * 90;
        ctx.setTransform(dpr, 0, sk * dpr, dpr, ox * dpr, y * dpr);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, tw + padX * 2, bh);
        ctx.setTransform(dpr, 0, 0, dpr, (ox + padX - sk * bh * 0.5) * dpr, (y + bh * 0.72) * dpr);
        ctx.fillStyle = fg;
        ctx.fillText(label, 0, 0);
        ctx.restore();
        return bh;
      };
      const h1 = box("Vassell Enha Atthayya", fs1, y1, "#ecf3fe", "#050a15", a);
      box("Full Stack Developer", fs2, y1 + h1 + 8, "#004dd1", "#ecf3fe", b);
    }
    function finale(t) {
      if (t < T.art) {
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#8fe9ff");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        return;
      }
      const k = easeOut(seg(t, T.art, T.art + 0.2));
      const sh = (1 - seg(t, T.art, T.art + 0.25)) * H * 0.012;
      ctx.save();
      ctx.translate(Math.sin(t * 140) * sh, Math.cos(t * 120) * sh);
      drawArt(lerp(1.16, 1.0, k) + 0.02 * (1 - seg(t, T.art, T.out)));
      ctx.restore();
      const f = 1 - seg(t, T.art, T.art + 0.07);
      if (f > 0) {
        ctx.fillStyle = `rgba(214,250,255,${f * 0.9})`;
        ctx.fillRect(0, 0, W, H);
      }
      nameplate(t);
    }

    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fillAll("#00040b");
      if (t < T.shatter) clockScene(t);
      else if (t < T.redIn) shatter(t);
      else if (t < T.flash) world(t);
      else finale(t);
    }

    /* ----- jam + audio ----- */
    function clock() {
      let t = aT + (performance.now() - aPerf) / 1000;
      if (musicOn && !audio.paused && !audio.seeking) {
        const now = audio.currentTime - P0;
        if (Math.abs(now - t) > 0.07) {
          aT = now;
          aPerf = performance.now();
          t = now;
        }
      }
      return t;
    }
    function stopSfx() {
      try {
        sfxNode?.stop();
      } catch {}
      sfxNode = null;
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
        sfxNode.connect(g).connect(o.out);
        sfxNode.start(0, Math.max(0, t));
      } catch {}
    }
    // Lengkung volume musik: masuk pelan-pelan, bengkak sesaat menjelang & sesudah potret
    // muncul (klimaks "As the Black Feathers Fall" ini jatuh di pertengahan lagu), lalu
    // turun lagi ke level dasar supaya pas Jukebox mengambil alih, suaranya mulus.
    function envelope(t) {
      const peak = Math.min(1, baseVol * 1.6);
      if (t < T.music) return baseVol * easeOut(seg(t, 0, T.music));
      const swellStart = T.art - 1.0;
      const swellEnd = T.art + 1.2;
      if (t < swellStart) return baseVol;
      if (t < T.art) return baseVol + (peak - baseVol) * easeIO(seg(t, swellStart, T.art));
      if (t < swellEnd) return peak + (baseVol - peak) * easeIO(seg(t, T.art, swellEnd));
      return baseVol;
    }
    function playFromCue() {
      lateMusic = false;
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
      stopSfx();
      if (audio) {
        audio.removeEventListener("loadedmetadata", seek);
        if (unlocked) {
          if (musicOn && !audio.paused) {
            audio.muted = false;
            if (audio.volume < 0.02) audio.volume = baseVol;
          } else playFromCue();
        }
        // belum ada interaksi: musik menunggu di unlock()
      }
      endIntro();
    }
    function frame() {
      if (dead) return;
      const t = Math.max(0, clock());
      draw(t);
      if (window.__introDebug) canvas.dataset.t = t.toFixed(3);
      if (unlocked && musicOn && audio.muted && t >= T.music) audio.muted = false;
      if (unlocked && lateMusic && t >= T.art) playFromCue();
      if (musicOn && !audio.muted) audio.volume = envelope(t);
      if (t >= T.out && !exiting) {
        exiting = true;
        wrap.current?.classList.add("out");
        outTimer = setTimeout(finish, 650);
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
      draw(0);
      if (!audio) return begin(0);
      const go = () => {
        if (running || dead) return;
        if (Math.abs(audio.currentTime - P0) > 1) {
          // metadata baru masuk: lompat ke posisi yang benar dulu
          audio.addEventListener("seeked", go, { once: true });
          seek();
          return;
        }
        musicOn = true;
        begin(Math.max(0, audio.currentTime - P0));
      };
      const fallback = () => {
        if (running || dead) return;
        audio.removeEventListener("playing", go);
        audio.removeEventListener("seeked", go);
        audio.pause();
        lateMusic = true;
        begin(0);
      };
      audio.addEventListener("playing", go, { once: true });
      audio.muted = true;
      audio.play().catch(fallback);
      waitTimer = setTimeout(fallback, 1500);
    }

    const key = (e) => {
      if (e.key === "Escape") finish();
    };
    const onResize = () => running && size();
    window.addEventListener("keydown", key);
    window.addEventListener("resize", onResize);
    listen();
    // Uji cepat: kalau browser mengizinkan suara tanpa interaksi (situs sudah "dipercaya"),
    // langsung buka kunci supaya musik pembuka terdengar sejak awal tanpa menunggu klik.
    if (!unlocked) {
      try {
        const probe = new Audio("/sfx/select.mp3");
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
    ctl.current = { skip: finish };
    ready.then(start);

    return () => {
      const wasDone = dead;
      dead = true; // mode Strict (dev) memasang efek dua kali: efek pertama tidak boleh ikut menjalankan animasi
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      clearTimeout(outTimer);
      clearTimeout(waitTimer);
      stopSfx();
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
  }, [src, at, theme]);

  const skip = () => (ctl.current ? ctl.current.skip() : endIntro());

  return (
    <div ref={wrap} className="intro-ov" role="dialog" aria-modal="true" aria-label="Pembuka situs">
      <canvas ref={ref} className="intro-canvas" aria-hidden="true" />
      <button type="button" className="intro-skip" onClick={skip}>
        Lewati
      </button>
    </div>
  );
}
