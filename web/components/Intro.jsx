"use client";
// Pembuka situs, digambar di <canvas> dan disinkronkan ke audio:
//   gaya Persona 3 Reload: tenggelam di laut biru (caustic + gelembung) -> pecahan kaca memantulkan potret
//   -> pecah ke Dark Hour 00:00 -> menu italic masuk tiap dentuman + petir -> kartu tarot membalik
//   -> siluet di depan jendela langit -> layar menu bawah air + nama, tepat saat lagu masuk puncak.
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
    let bolts = [];
    let bub = [];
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
      bolts = [...STRONG].sort().map((t, i) => ({
        t,
        slab: i % 2 === 1,
        pts: Array.from({ length: 3 }, () => {
          let x = 0.1 + r4() * 0.8;
          const pts = [[x, -0.05]];
          for (let y = 0; y < 1.1; y += 0.07 + r4() * 0.06) {
            x += (r4() - 0.5) * 0.09;
            pts.push([x, y]);
          }
          return pts;
        }),
      }));
      const r5 = rng(12);
      bub = Array.from({ length: 46 }, (_, i) => ({ x: r5(), y: r5() * 1.2, r: 2 + r5() * r5() * 12, sp: 0.06 + r5() * 0.12, w: 1 + r5() * 2, ph: r5() * 6, front: i % 6 === 0 }));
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

    /* ===== Persona 3 Reload: air, gelembung, pecahan kaca, menu ===== */
    // Riset: UI P3R dibangun dari warna biru P3 + tema air mengalir & gelembung ("lautan pikiran"),
    // karakter melayang/tenggelam, wajah terpantul di pecahan kaca, kartu yang membalik, teks italic bertumpuk.
    const CY = "#5ee7ff";
    const WH = "#f2fbff";
    const RB = "#ff2a4d";
    const WORDS = ["PROFIL", "SKILLS", "PROYEK", "REFERENSI", "PLAYGROUND", "KONTAK"];
    const ZIG = [0, 0.045, -0.01, 0.055, 0.02, 0.065];
    const NOW = new Date();
    const DATE = `${String(NOW.getMonth() + 1).padStart(2, "0")}/${String(NOW.getDate()).padStart(2, "0")}`;
    const DAY = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][NOW.getDay()];
    const SHARD = [
      { fz: 2.1, dx: 0.04, dy: 0.24, r: -0.08, flip: false },
      { fz: 1.35, dx: 0.0, dy: 0.18, r: 0.12, flip: true },
      { fz: 1.6, dx: -0.02, dy: 0.2, r: 0.04, flip: false },
      { fz: 2.4, dx: 0.03, dy: 0.26, r: -0.15, flip: true },
    ];
    const M = () => Math.min(W, H);
    const fade = (c, a) => {
      if (a <= 0) return;
      ctx.fillStyle = c;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    };

    function fig(img, cx, cy, h, rot = 0, flip = false, a = 1) {
      if (!img) return;
      const w = (h * img.width) / img.height;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    function water(t) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#3d9bff");
      g.addColorStop(0.42, "#0b45dc");
      g.addColorStop(1, "#021459");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const x = W * (0.04 + i * 0.15) + Math.sin(t * 0.9 + i * 1.7) * W * 0.03;
        const w0 = W * (0.015 + (i % 3) * 0.01);
        const lg = ctx.createLinearGradient(0, 0, 0, H * 0.95);
        lg.addColorStop(0, `rgba(190,235,255,${0.12 + 0.06 * Math.sin(t * 1.7 + i)})`);
        lg.addColorStop(1, "rgba(190,235,255,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(x - w0, 0);
        ctx.lineTo(x + w0, 0);
        ctx.lineTo(x + w0 * 5 + W * 0.14, H * 0.95);
        ctx.lineTo(x - w0 * 3 + W * 0.14, H * 0.95);
        ctx.fill();
      }
      ctx.lineWidth = 2 * U;
      for (let j = 0; j < 6; j++) {
        const y = H * (0.02 + j * 0.04);
        ctx.strokeStyle = `rgba(220,245,255,${0.2 - j * 0.03})`;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const x = (i / 48) * W;
          const yy = y + Math.sin((i / 48) * 9 + t * 2.2 + j * 1.3) * H * 0.008 + Math.sin((i / 48) * 23 - t * 3 + j) * H * 0.004;
          i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function bubbles(t, front, k = 1) {
      bub.forEach((b) => {
        if (b.front !== front) return;
        const y = (((b.y - t * b.sp) % 1.2) + 1.2) % 1.2 - 0.1;
        const x = b.x + Math.sin(t * b.w + b.ph) * 0.012;
        const r = b.r * U * (front ? 2.2 : 1);
        ctx.beginPath();
        ctx.arc(x * W, y * H, r, 0, TAU);
        ctx.fillStyle = `rgba(200,240,255,${0.1 * k})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(230,250,255,${0.6 * k})`;
        ctx.lineWidth = Math.max(1, r * 0.13);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x * W - r * 0.35, y * H - r * 0.35, r * 0.22, 0, TAU);
        ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
        ctx.fill();
      });
    }

    // teks raksasa vertikal bergaris tepi (seperti nama karakter di menu)
    function vword(txt, t, col, x = 0.06) {
      ctx.save();
      ctx.translate(W * x, H * 1.05 - ((t * 0.04) % 1) * H * 0.2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = `italic 900 ${M() * 0.3}px ${FONT}`;
      ctx.textBaseline = "middle";
      ctx.lineWidth = 2.2 * U;
      ctx.strokeStyle = col;
      ctx.strokeText(txt, 0, 0);
      ctx.restore();
    }

    function label(txt, x, y, fs, rot, fill, o = {}) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(0.88, 1);
      ctx.font = `italic 900 ${fs}px ${FONT}`;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = o.align || "left";
      ctx.lineJoin = "round";
      if (o.glow) {
        ctx.shadowColor = o.glow;
        ctx.shadowBlur = fs * 0.35;
      }
      if (o.shadow) {
        ctx.fillStyle = o.shadow;
        ctx.fillText(txt, fs * 0.07, fs * 0.07);
      }
      if (o.stroke) {
        ctx.lineWidth = fs * 0.12;
        ctx.strokeStyle = o.stroke;
        ctx.strokeText(txt, 0, 0);
      }
      ctx.fillStyle = fill;
      ctx.fillText(txt, 0, 0);
      const w = ctx.measureText(txt).width * 0.88;
      ctx.restore();
      return w;
    }

    // sapuan kuas bergerigi (penanda pilihan menu)
    function brush(x, y, w, h, rot, col, seed, k = 1) {
      const r = rng(seed);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      const n = 14;
      const ww = w * k;
      for (let i = 0; i <= n; i++) ctx.lineTo((i / n) * ww, -h * 0.5 + (r() - 0.5) * h * 0.5);
      ctx.lineTo(ww + h * 0.4, 0);
      for (let i = n; i >= 0; i--) ctx.lineTo((i / n) * ww - h * 0.2, h * 0.5 + (r() - 0.5) * h * 0.5);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    }

    // HUD kalender: tanggal hari ini, fase bulan, keterangan waktu
    function hud(a, sub) {
      if (a <= 0) return;
      const s = M() / 900;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W * 0.035 - (1 - a) * 80 * s, H * 0.05);
      ctx.beginPath();
      ctx.arc(34 * s, 40 * s, 26 * s, 0, TAU);
      ctx.fillStyle = WH;
      ctx.shadowColor = CY;
      ctx.shadowBlur = 18 * s;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3 * s;
      ctx.strokeStyle = CY;
      ctx.beginPath();
      ctx.arc(34 * s, 40 * s, 34 * s, 0, TAU);
      ctx.stroke();
      const w = label(DATE, 82 * s, 66 * s, 64 * s, -0.05, WH, { shadow: "rgba(0,18,90,0.55)" });
      label(DAY, 92 * s + w, 66 * s, 30 * s, -0.05, CY, { shadow: "rgba(0,18,90,0.55)" });
      ctx.fillStyle = "#021459";
      ctx.save();
      ctx.translate(82 * s, 80 * s);
      ctx.transform(1, 0, -0.25, 1, 0, 0);
      ctx.fillRect(0, 0, 150 * s, 26 * s);
      ctx.restore();
      label(sub, 92 * s, 100 * s, 20 * s, 0, WH);
      ctx.restore();
    }

    function clouds(t, k = 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
      [[0.15, 0.2, 1], [0.48, 0.12, 0.8], [0.82, 0.25, 1.2], [0.3, 0.42, 0.7]].forEach(([x, y, s], i) => {
        const cx = (x + t * 0.01 * (i + 1)) * W;
        const cy = y * H;
        const r = M() * 0.06 * s;
        ctx.beginPath();
        [[0, 0, 1], [1, 0.2, 0.8], [-1, 0.25, 0.75], [0.5, -0.4, 0.8], [-0.5, -0.3, 0.7]].forEach(([dx, dy, rr]) => {
          ctx.moveTo(cx + dx * r + rr * r, cy + dy * r);
          ctx.arc(cx + dx * r, cy + dy * r, rr * r, 0, TAU);
        });
        ctx.fill();
      });
    }

    function ripple(cx, cy, t0, t, big = 1) {
      const q = seg(t, t0, t0 + 0.6);
      if (q <= 0 || q >= 1) return;
      const e = easeOut(q);
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, e * W * 0.32 * big * (1 - i * 0.35), e * H * 0.08 * big * (1 - i * 0.35), 0, 0, TAU);
        ctx.strokeStyle = `rgba(235,250,255,${(1 - q) * 0.85})`;
        ctx.lineWidth = (big > 1 ? 5 : 2.5) * U;
        ctx.stroke();
      }
    }

    /* 1. tenggelam di lautan pikiran */
    function sceneSea(t) {
      water(t);
      vword("VASSELL", t, "rgba(220,245,255,0.18)");
      bubbles(t, false);
      const k = easeOut(seg(t, 0, 1.15));
      const cx = W * 0.6;
      const cy = lerp(-H * 0.15, H * 0.5, k);
      ctx.save();
      ctx.shadowColor = CY;
      ctx.shadowBlur = 26 * U;
      fig(imgs.sil, cx, cy, H * 0.72, Math.PI + 0.5 - k * 0.32 + Math.sin(t * 1.5) * 0.04, true);
      ctx.restore();
      ripple(cx, H * 0.46, T.crack, t, 2);
      T.jumps.forEach((j, i) => ripple(W * (0.3 + i * 0.15), H * (0.3 + (i % 2) * 0.3), j, t));
      bubbles(t, true);
      hud(easeOut(seg(t, T.crack, T.crack + 0.22)), "MIDNIGHT");
      fade("#000410", 1 - seg(t, 0, 0.3));
      fade(WH, seg(t, T.collage - 0.07, T.collage));
    }

    /* 2. pecahan kaca yang memantulkan potret */
    function sceneShards(t) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#f2fbff");
      g.addColorStop(0.5, "#9ad6ff");
      g.addColorStop(1, "#2c74ff");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      clouds(t);
      vword("MEMENTO MORI", t, "rgba(20,80,220,0.16)", 0.94);
      panels.forEach((p, i) => {
        const k = easeOut(seg(t, T.collage + i * 0.06, T.collage + i * 0.06 + 0.24));
        if (k <= 0) return;
        const s = SHARD[i];
        ctx.save();
        ctx.translate(p.cx, p.cy + Math.sin(t * 2 + i) * H * 0.008 + (1 - k) * H * 0.1);
        ctx.rotate((1 - k) * (i % 2 ? 0.25 : -0.25) + Math.sin(t * 1.3 + i) * 0.012);
        const sc = lerp(0.8, 1, k);
        ctx.scale(sc, sc);
        ctx.translate(-p.cx, -p.cy);
        ctx.globalAlpha = k;
        path(p.poly);
        ctx.save();
        ctx.clip();
        const bg = ctx.createLinearGradient(p.cx, p.cy - H * 0.3, p.cx, p.cy + H * 0.3);
        bg.addColorStop(0, "#2a6bff");
        bg.addColorStop(1, "#031c86");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const h = H * s.fz;
        fig(imgs.duo, p.cx + s.dx * h + Math.sin(t * 1.5 + i) * U * 6, p.cy + s.dy * h, h, s.r, s.flip);
        const gl = seg(t, T.glint + i * 0.03, T.glint + 0.16 + i * 0.03);
        if (gl > 0 && gl < 1) {
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          const x = lerp(-0.4, 1.3, easeIO(gl)) * W;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + W * 0.08, 0);
          ctx.lineTo(x + W * 0.08 - H * 0.5, H);
          ctx.lineTo(x - H * 0.5, H);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(0, 0, W, H * 0.35);
        ctx.restore();
        path(p.poly);
        ctx.lineJoin = "round";
        ctx.lineWidth = 5 * U;
        ctx.strokeStyle = WH;
        ctx.stroke();
        ctx.lineWidth = 1.5 * U;
        ctx.strokeStyle = CY;
        ctx.stroke();
        ctx.restore();
      });
      const sec = 52 + Math.floor(seg(t, T.collage, T.shatter - 0.05) * 7.99);
      const fs = clamp(M() * 0.13, 40, 120);
      label(`23:59:${sec}`, W * 0.96, H * 0.93, fs, -0.06, WH, { align: "right", stroke: "#0b3fd6", glow: CY });
      hud(1, "MIDNIGHT");
    }

    function moonDisc(cx, cy, r) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 3.2);
      g.addColorStop(0, "rgba(140,255,200,0.5)");
      g.addColorStop(1, "rgba(0,60,40,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const d = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      d.addColorStop(0, "#f0fff4");
      d.addColorStop(1, "#7ef0b0");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fillStyle = d;
      ctx.fill();
      ctx.fillStyle = "rgba(40,150,100,0.2)";
      [[-0.35, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.4, -0.35, 0.09]].forEach(([x, y, k]) => {
        ctx.beginPath();
        ctx.arc(cx + x * r, cy + y * r, k * r, 0, TAU);
        ctx.fill();
      });
    }

    /* 3. Dark Hour: langit hijau, 00:00 */
    function sceneGreen(t) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#010d08");
      g.addColorStop(0.6, "#06301e");
      g.addColorStop(1, "#010a06");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const r = M() * 0.22 * (1 + 0.05 * seg(t, T.shatter, T.redIn));
      moonDisc(W / 2, H * 0.42, r);
      const a = easeOut(seg(t, T.black - 0.03, T.black + 0.08));
      if (a > 0) {
        const fs = clamp(M() * 0.3, 80, 280);
        const sc = lerp(1.5, 1, a);
        const j = (1 - seg(t, T.black, T.black + 0.15)) * U * 8;
        ctx.save();
        ctx.translate(W / 2 + Math.sin(t * 170) * j, H * 0.5);
        ctx.scale(sc, sc);
        ctx.globalAlpha = a;
        label("00:00", 0, fs * 0.35, fs, -0.06, "#eafff3", { align: "center", stroke: "#021a10", glow: "#7ef0b0" });
        label("DARK HOUR", 0, fs * 0.72, fs * 0.2, -0.06, "#7ef0b0", { align: "center" });
        ctx.restore();
      }
    }

    let snap = null;
    function sceneShatter(t) {
      if (!snap) {
        sceneShards(T.shatter - 0.01);
        snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        snap.getContext("2d").drawImage(canvas, 0, 0);
      }
      sceneGreen(t);
      const k = seg(t, T.shatter, T.shatter + 0.36);
      const e = easeOut(k);
      G.cells.forEach((c) => {
        const dx = c.cx - G.C[0];
        const dy = c.cy - G.C[1];
        ctx.save();
        ctx.globalAlpha = 1 - seg(k, 0.55, 1);
        ctx.translate(c.cx + dx * e * 1.6, c.cy + dy * e * 1.6 + e * e * H * 0.3 * c.tone);
        ctx.rotate(c.spin * e * 1.8);
        const sc = 1 - e * 0.3;
        ctx.scale(sc, sc);
        ctx.translate(-c.cx, -c.cy);
        path(c.poly);
        ctx.save();
        ctx.clip();
        ctx.drawImage(snap, 0, 0, W, H);
        ctx.restore();
        path(c.poly);
        ctx.strokeStyle = WH;
        ctx.lineWidth = 2 * U;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.restore();
      });
      fade(WH, 1 - seg(t, T.shatter, T.shatter + 0.08));
    }

    function bolt(b, a) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = ctx.lineJoin = "round";
      b.forEach((pts, i) => {
        [[14, `rgba(94,231,255,${0.35 * a})`], [5, `rgba(180,245,255,${0.9 * a})`], [2, `rgba(255,255,255,${a})`]].forEach(([w, c]) => {
          ctx.beginPath();
          pts.forEach((p, j) => (j ? ctx.lineTo(p[0] * W, p[1] * H) : ctx.moveTo(p[0] * W, p[1] * H)));
          ctx.lineWidth = w * U * (i ? 0.6 : 1);
          ctx.strokeStyle = c;
          ctx.stroke();
        });
      });
      ctx.restore();
    }

    /* 4. menu ala P3R, masuk di tiap dentuman */
    function sceneMenu(t) {
      let n = 0;
      let last = HITS[0];
      HITS.forEach((h) => {
        if (t >= h) {
          n++;
          last = h;
        }
      });
      const kick = n ? 1 + 0.018 * (1 - seg(t, last, last + 0.12)) : 1;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(kick, kick);
      ctx.translate(-W / 2, -H / 2);
      water(t);
      vword("VASSELL", t, "rgba(220,245,255,0.22)");
      bubbles(t, false);
      const bob = Math.sin(t * 1.4) * H * 0.015;
      const ent = easeOut(seg(t, T.redIn, T.attack + 0.3));
      ctx.save();
      ctx.shadowColor = CY;
      ctx.shadowBlur = 30 * U;
      fig(imgs.duo, W * (W < 700 ? 0.42 : 0.3), H * 0.52 + bob + (1 - ent) * H * 0.4, H * 1.25, Math.PI * 0.9 + Math.sin(t * 0.8) * 0.03, false, ent);
      ctx.restore();
      const fs = clamp(M() * 0.085, 26, 76);
      const x0 = W * (W < 700 ? 0.36 : 0.56);
      const y0 = H * 0.24;
      const sel = n ? (n - 1) % WORDS.length : -1;
      WORDS.forEach((wd, i) => {
        const at = HITS[i];
        const k = easeOut(seg(t, at, at + 0.14));
        if (k <= 0) return;
        const x = x0 + ZIG[i] * W + (1 - k) * W * 0.2;
        const y = y0 + i * fs * 0.98;
        const on = i === sel;
        ctx.save();
        ctx.globalAlpha = k;
        if (on) {
          const pk = easeOut(seg(t, last, last + 0.1));
          brush(x - fs * 0.3, y - fs * 0.32, fs * wd.length * 0.75, fs * 0.55, -0.1, "#02081f", 17 + n, pk);
          brush(x - fs * 0.15, y - fs * 0.38, fs * wd.length * 0.7, fs * 0.3, -0.1, RB, 31 + n, pk);
          label(wd, x, y, fs * 1.12, -0.1, WH, { shadow: "#02081f" });
        } else {
          label(wd, x, y, fs, -0.1, "#bfe6ff", { shadow: "rgba(0,18,90,0.6)" });
        }
        ctx.restore();
      });
      if (sel >= 0) {
        const fs2 = clamp(M() * 0.028, 12, 22);
        label(`> Buka ${WORDS[sel].toLowerCase()}`, W * 0.96, H * 0.94, fs2, 0, WH, { align: "right" });
      }
      bubbles(t, true);
      ctx.restore();
      bolts.forEach((b) => {
        const q = seg(t, b.t, b.t + 0.18);
        if (q <= 0 || q >= 1) return;
        if (b.slab) {
          const x = lerp(-0.6, 1.4, easeOut(q)) * W;
          ctx.fillStyle = `rgba(240,250,255,${0.9 * (1 - q)})`;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + W * 0.22, 0);
          ctx.lineTo(x + W * 0.22 - H * 0.4, H);
          ctx.lineTo(x - H * 0.4, H);
          ctx.fill();
        } else bolt(b.pts, 1 - q);
        fade(WH, (1 - seg(q, 0, 0.35)) * 0.45);
      });
      fade("#03165e", 1 - seg(t, T.redIn, T.redIn + 0.12));
    }

    /* 5. kartu tarot membalik dalam cahaya putih */
    function sceneCard(t) {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#7fd2ff");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(t * 0.4);
      ctx.fillStyle = "rgba(40,130,255,0.12)";
      for (let i = 0; i < 16; i++) {
        ctx.rotate(TAU / 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-M() * 0.05, -Math.hypot(W, H));
        ctx.lineTo(M() * 0.05, -Math.hypot(W, H));
        ctx.fill();
      }
      ctx.restore();
      const ch = M() * 0.66;
      const cw = ch * 0.58;
      const inK = easeOut(seg(t, T.giant, T.white + 0.1));
      const fl = easeIO(seg(t, T.rstar - 0.06, T.rburst + 0.04));
      const out = easeIn(seg(t, T.red2 - 0.14, T.red2));
      const front = fl > 0.5;
      ctx.save();
      ctx.translate(W / 2, H / 2 + (1 - inK) * H * 0.2);
      ctx.rotate((1 - inK) * -0.4 + Math.sin(t * 2) * 0.02);
      ctx.scale(Math.abs(Math.cos(fl * Math.PI)) * (1 + out * 2), 1 + out * 2);
      ctx.globalAlpha = inK * (1 - out);
      ctx.shadowColor = "rgba(0,40,140,0.35)";
      ctx.shadowBlur = 30 * U;
      ctx.fillStyle = front ? "#0b45dc" : "#021459";
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.shadowBlur = 0;
      ctx.lineWidth = 4 * U;
      ctx.strokeStyle = WH;
      ctx.strokeRect(-cw / 2 + 8 * U, -ch / 2 + 8 * U, cw - 16 * U, ch - 16 * U);
      if (!front) {
        ctx.strokeStyle = "rgba(94,231,255,0.5)";
        ctx.lineWidth = 1.2 * U;
        for (let i = -6; i <= 6; i++) {
          ctx.beginPath();
          ctx.moveTo(-cw / 2 + 14 * U, (i / 6) * ch * 0.45);
          ctx.lineTo(0, (i / 6) * ch * 0.45 - ch * 0.12);
          ctx.lineTo(cw / 2 - 14 * U, (i / 6) * ch * 0.45);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, cw * 0.22, 0, TAU);
        ctx.fillStyle = WH;
        ctx.fill();
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-cw / 2 + 12 * U, -ch / 2 + 12 * U, cw - 24 * U, ch - 24 * U);
        ctx.clip();
        fig(imgs.duo, 0, ch * 0.12, ch * 1.1, 0, false);
        ctx.restore();
        label("0", 0, -ch * 0.34, ch * 0.12, 0, WH, { align: "center", stroke: "#021459" });
        label("THE FOOL", 0, ch * 0.42, ch * 0.075, 0, WH, { align: "center", stroke: "#021459" });
      }
      ctx.restore();
      fade(WH, (1 - seg(t, T.giant, T.giant + 0.12)) + out);
    }

    /* 6. siluet di depan jendela langit */
    function sceneWindow(t) {
      const push = 1 + 0.06 * seg(t, T.red2, T.zoom) + 0.7 * easeIn(seg(t, T.zoom, T.flash));
      const bump = (1 - easeOut(seg(t, T.land, T.land + 0.25))) * H * 0.012 * (t > T.land ? 1 : 0);
      const fx = W * 0.5;
      const fy = H * 0.74;
      ctx.save();
      ctx.translate(fx, fy * 0.85 + bump);
      ctx.scale(push, push);
      ctx.translate(-fx + Math.sin(t * 0.7) * W * 0.015, -fy * 0.85);
      ctx.fillStyle = "#f4fbff";
      ctx.fillRect(-W, -H, W * 3, H * 3);
      const cols = W < 700 ? 2 : 3;
      const ww = W * (cols === 2 ? 0.36 : 0.22);
      const gap = W * 0.06;
      const left = W / 2 - (cols * ww + (cols - 1) * gap) / 2;
      for (let c = 0; c < cols; c++) {
        const x = left + c * (ww + gap);
        const y = H * 0.08;
        const h = H * 0.56;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, ww, h);
        ctx.clip();
        const sg = ctx.createLinearGradient(0, y, 0, y + h);
        sg.addColorStop(0, "#1d8bff");
        sg.addColorStop(1, "#7fd2ff");
        ctx.fillStyle = sg;
        ctx.fillRect(x, y, ww, h);
        clouds(t + c * 3, 0.9);
        ctx.restore();
        ctx.fillStyle = "#f4fbff";
        ctx.fillRect(x + ww / 2 - 4 * U, y, 8 * U, h);
        ctx.fillRect(x, y + h * 0.5 - 4 * U, ww, 8 * U);
        ctx.fillRect(x + ww * 0.15, y + h * 0.62, 10 * U, h * 0.3);
      }
      const fl = ctx.createLinearGradient(0, H * 0.7, 0, H);
      fl.addColorStop(0, "#d6efff");
      fl.addColorStop(1, "#8fc8ff");
      ctx.fillStyle = fl;
      ctx.fillRect(-W, fy, W * 3, H);
      // siluet bangkit dari balik pagar pembatas (asetnya setengah badan)
      const up = easeOut(seg(t, T.fall, T.stand));
      const over = Math.sin(clamp(seg(t, T.fall, T.stand)) * Math.PI) * H * 0.015;
      if (up > 0) {
        ctx.save();
        ctx.shadowColor = "rgba(94,231,255,0.8)";
        ctx.shadowBlur = 18 * U;
        fig(imgs.sil, W * 0.5, lerp(fy + H * 0.3, fy - H * 0.2, up) - over, H * 0.56, 0, false);
        ctx.restore();
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-W, fy - H * 0.02, W * 3, H);
      ctx.fillStyle = "#0b45dc";
      ctx.fillRect(-W, fy - H * 0.02, W * 3, 5 * U);
      ctx.fillStyle = "rgba(11,69,220,0.12)";
      for (let i = -2; i < 24; i++) ctx.fillRect(i * W * 0.06 - (t * W * 0.02) % (W * 0.06), fy + H * 0.02, 4 * U, H);
      ctx.restore();
      const a = easeOut(seg(t, T.rise, T.rise + 0.3));
      if (a > 0) {
        const fs = clamp(M() * 0.07, 22, 62);
        ctx.save();
        ctx.globalAlpha = a;
        label("MEMENTO", W * 0.05 - (1 - a) * 60, H * 0.86, fs, -0.08, "#0b45dc", {});
        label("MORI", W * 0.1 - (1 - a) * 90, H * 0.86 + fs * 0.95, fs, -0.08, "#021459", {});
        ctx.restore();
      }
      if (t >= T.snap) {
        const q = seg(t, T.snap, T.snap + 0.25);
        ctx.strokeStyle = `rgba(11,69,220,${0.6 * (1 - q)})`;
        ctx.lineWidth = 2 * U;
        for (let i = 0; i < 18; i++) {
          const an = (i / 18) * TAU;
          const r0 = M() * (0.5 - q * 0.2);
          ctx.beginPath();
          ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0);
          ctx.lineTo(W / 2 + Math.cos(an) * W, H / 2 + Math.sin(an) * W);
          ctx.stroke();
        }
      }
      fade(WH, 1 - seg(t, T.red2, T.red2 + 0.15));
      fade(WH, easeIn(seg(t, T.zoom, T.flash)));
    }

    function nameplate(t) {
      const fs = clamp(Math.min(W * 0.09, H * 0.12), 34, 118);
      const x0 = W * 0.05;
      const y0 = H * (W < 700 ? 0.62 : 0.5);
      const LINES = [["VASSELL", 0], ["ENHA", 0.5], ["ATTHAYYA", 0.15]];
      LINES.forEach(([txt, off], i) => {
        const a = easeOut(seg(t, T.plate + i * 0.08, T.plate + i * 0.08 + 0.3));
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha = a;
        label(txt, x0 + off * fs - (1 - a) * W * 0.15, y0 + i * fs * 0.92, fs, -0.09, WH, { shadow: "#021459", glow: "rgba(94,231,255,0.6)" });
        ctx.restore();
      });
      const b = easeOut(seg(t, T.plate + 0.3, T.plate + 0.6));
      if (b > 0) {
        const fs2 = fs * 0.32;
        const y = y0 + 3 * fs * 0.92 + fs2 * 0.2;
        brush(x0 + fs * 0.1, y - fs2 * 0.35, fs2 * 11.5, fs2 * 1.25, -0.09, RB, 77, b);
        ctx.save();
        ctx.globalAlpha = b;
        label("FULL STACK DEVELOPER", x0 + fs * 0.25, y, fs2, -0.09, WH, { shadow: "#02081f" });
        ctx.restore();
      }
    }
    function finale(t) {
      if (t < T.art) {
        fade(WH, 1);
        return;
      }
      water(t);
      vword("VASSELL", t, "rgba(220,245,255,0.3)", W < 700 ? 0.9 : 0.06);
      bubbles(t, false);
      const k = easeOut(seg(t, T.art, T.art + 0.5));
      ctx.save();
      ctx.shadowColor = CY;
      ctx.shadowBlur = 36 * U;
      fig(imgs.duo, W * (W < 700 ? 0.6 : 0.7), H * 0.55 + Math.sin(t * 1.3) * H * 0.012 + (1 - k) * H * 0.15, H * 1.08 * lerp(1.12, 1, k), -0.1, false, W < 700 ? 0.8 : 1);
      ctx.restore();
      bubbles(t, true, 0.8);
      hud(easeOut(seg(t, T.art + 0.1, T.art + 0.4)), "DARK HOUR");
      nameplate(t);
      fade(WH, 1 - seg(t, T.art, T.art + 0.18));
    }

    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fillAll("#00040b");
      if (t < T.collage) sceneSea(t);
      else if (t < T.shatter) sceneShards(t);
      else if (t < T.redIn) sceneShatter(t);
      else if (t < T.giant) sceneMenu(t);
      else if (t < T.red2) sceneCard(t);
      else if (t < T.flash) sceneWindow(t);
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
