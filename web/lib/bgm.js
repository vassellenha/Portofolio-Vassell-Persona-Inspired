// Satu elemen <audio> untuk seluruh situs. Intro memulai lagu di sini, lalu Jukebox mengambil alih
// elemen yang sama sehingga musik tidak terputus saat intro selesai.
let el = null;

export function sharedAudio() {
  if (typeof window === "undefined") return null;
  if (!el) {
    el = new Audio();
    el.preload = "none";
  }
  return el;
}

// Apakah elemen sedang memuat file ini? (src elemen berupa URL absolut, file berupa path)
export function samePath(a, file) {
  if (!a || !a.src || !file) return false;
  try {
    return decodeURIComponent(new URL(a.src, location.href).pathname) === file;
  } catch {
    return false;
  }
}

// Lagu portofolio: setelah layar loading (Enter Portfolio) lagu judul berganti ke lagu ini dengan crossfade.
export const PORTFOLIO_SONG = "/music/color-your-night.mp3";

function prefVol() {
  try {
    const p = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
    if (p && p.v === 2 && typeof p.vol === "number") return p.vol;
  } catch {}
  return 0.4;
}
function ramp(a, to, ms, done) {
  cancelAnimationFrame(a.__ramp);
  const from = a.volume;
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) a.__ramp = requestAnimationFrame(step);
    else done?.();
  };
  a.__ramp = requestAnimationFrame(step);
}

/** Putar lagu portofolio di elemen bersama (Jukebox ikut mengadopsinya), naik pelan. Menghormati pilihan "musik mati". */
export function playPortfolioSong(ms = 1400) {
  const a = sharedAudio();
  if (!a) return;
  try {
    if (sessionStorage.getItem("p5:bgm-off") === "1") return;
  } catch {}
  // selama Dark Hour lagu Dark Hour yang berbunyi (DarkHour.jsx mengurusnya)
  if (document.documentElement.classList.contains("darkhour")) return;
  const vol = prefVol();
  if (samePath(a, PORTFOLIO_SONG) && !a.paused) return ramp(a, vol, 400);
  a.loop = false;
  a.muted = false;
  a.volume = 0;
  if (!samePath(a, PORTFOLIO_SONG)) a.src = PORTFOLIO_SONG;
  try {
    a.currentTime = 0;
  } catch {}
  a.play()
    .then(() => ramp(a, vol, ms))
    .catch(() => {});
}

/** Pelankan lalu hentikan musik di elemen bersama (dipakai saat kembali ke layar judul). */
export function fadeOutShared(ms = 900) {
  const a = sharedAudio();
  if (!a || a.paused) return;
  const vol = a.volume;
  ramp(a, 0, ms, () => {
    a.pause();
    a.volume = vol; // volume pilihan pengunjung dipulihkan untuk pemutaran berikutnya
  });
}
